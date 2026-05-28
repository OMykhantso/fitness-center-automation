import { Response } from 'express';
import { prisma } from '../server';
import { AuthenticatedRequest } from '../types';

export const getAttendance = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, classId, startDate, endDate } = req.query;

    // Отримати Attendance записи (для класів)
    const where: any = {};
    if (userId) where.userId = userId;
    if (classId) where.classId = classId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const attendance = await prisma.attendance.findMany({
      where,
      include: { user: true, class: true },
      orderBy: { date: 'desc' },
    });

    // Отримати GymCheckIn записи (для загальних відвідувань)
    // @ts-ignore - gymCheckIn table exists after migration
    const gymCheckInWhere: any = {};
    if (userId) gymCheckInWhere.userId = userId;
    if (startDate || endDate) {
      gymCheckInWhere.checkInTime = {};
      if (startDate) gymCheckInWhere.checkInTime.gte = new Date(startDate as string);
      if (endDate) gymCheckInWhere.checkInTime.lte = new Date(endDate as string);
    }

    // @ts-ignore - gymCheckIn table exists after migration
    const gymCheckIns = await prisma.gymCheckIn.findMany({
      where: gymCheckInWhere,
      include: { user: true },
      orderBy: { checkInTime: 'desc' },
    });

    // Об'єднати обидва типи записів
    const allRecords = [
      ...attendance.map((a) => ({
        ...a,
        type: 'class' as const,
        date: a.date,
        checkInTime: a.checkInTime,
      })),
      ...gymCheckIns.map((g) => ({
        ...g,
        type: 'gym' as const,
        date: g.checkInTime,
        className: 'Загальне відвідування',
      })),
    ].sort((a, b) => {
      const dateA = new Date(a.date || a.checkInTime).getTime();
      const dateB = new Date(b.date || b.checkInTime).getTime();
      return dateB - dateA; // Сортування за спаданням
    });

    res.json({ 
      attendance: allRecords, 
      classAttendance: attendance,
      gymCheckIns: gymCheckIns,
      total: allRecords.length 
    });
  } catch (error) {
    console.error('GetAttendance error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
};

export const recordAttendance = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can record attendance' });
    }

    const { userId, classId, date, status, qrCode } = req.body;

    // Якщо передано QR-код, знайти користувача
    let actualUserId = userId;
    if (qrCode && !userId) {
      const user = await prisma.user.findUnique({
        where: { qrCode },
        select: { id: true },
      });
      if (!user) {
        return res.status(404).json({ error: 'Invalid QR code' });
      }
      actualUserId = user.id;
    }

    if (!actualUserId || !classId || !date) {
      return res.status(400).json({ error: 'userId/qrCode, classId, and date are required' });
    }

    const attendance = await prisma.attendance.upsert({
      where: {
        userId_classId_date: {
          userId: actualUserId,
          classId,
          date: new Date(date),
        },
      },
      update: { 
        status: status || 'PRESENT',
        checkInTime: status === 'PRESENT' ? new Date() : undefined,
      },
      create: {
        userId: actualUserId,
        classId,
        date: new Date(date),
        status: status || 'PRESENT',
        checkInTime: status === 'PRESENT' ? new Date() : undefined,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        class: {
          select: { id: true, name: true },
        },
      },
    });

    res.status(201).json({ message: 'Attendance recorded', attendance });
  } catch (error) {
    console.error('RecordAttendance error:', error);
    res.status(500).json({ error: 'Failed to record attendance' });
  }
};
