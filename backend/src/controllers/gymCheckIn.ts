import { Response } from 'express';
import { prisma } from '../server';
import { AuthenticatedRequest } from '../types';
import QRCode from 'qrcode';
import { validateQRCode, validateDateRange } from '../utils/validation';

// Отримати QR-код користувача
export const getMyQRCode = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      // @ts-ignore - qrCode field exists after migration
      select: { id: true, name: true, email: true, qrCode: true, membershipType: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Генеруємо QR-код як Data URL
    // @ts-ignore - qrCode field exists after migration
    const qrCodeDataUrl = await QRCode.toDataURL(user.qrCode, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    res.json({
      // @ts-ignore - qrCode field exists after migration
      qrCode: user.qrCode,
      qrCodeImage: qrCodeDataUrl,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        membershipType: user.membershipType,
      },
    });
  } catch (error) {
    console.error('GetMyQRCode error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
};

// Сканувати QR-код і відмітити вхід в зал
export const checkIn = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { qrCode } = req.body;

    // Валідація QR-коду
    const validation = validateQRCode(qrCode);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    // Знайти користувача за QR-кодом
    const user = await prisma.user.findUnique({
      // @ts-ignore - qrCode field exists after migration
      where: { qrCode },
      select: { id: true, name: true, email: true, membershipType: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'Invalid QR code' });
    }

    // Перевірити чи є активний check-in без check-out
    // @ts-ignore - gymCheckIn table exists after migration
    const activeCheckIn = await prisma.gymCheckIn.findFirst({
      where: {
        userId: user.id,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });

    if (activeCheckIn) {
      return res.status(400).json({
        error: 'User already checked in',
        checkIn: activeCheckIn,
      });
    }

    // Створити новий check-in
    // @ts-ignore - gymCheckIn table exists after migration
    const checkIn = await prisma.gymCheckIn.create({
      data: {
        userId: user.id,
        method: 'QR_CODE',
      },
    });

    res.status(201).json({
      message: `Welcome, ${user.name}!`,
      checkIn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        membershipType: user.membershipType,
      },
    });
  } catch (error) {
    console.error('CheckIn error:', error);
    res.status(500).json({ error: 'Failed to check in' });
  }
};

// Відмітити вихід із залу
export const checkOut = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { qrCode } = req.body;

    // Валідація QR-коду
    const validation = validateQRCode(qrCode);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    // Знайти користувача за QR-кодом
    const user = await prisma.user.findUnique({
      // @ts-ignore - qrCode field exists after migration
      where: { qrCode },
      select: { id: true, name: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'Invalid QR code' });
    }

    // Знайти активний check-in
    // @ts-ignore - gymCheckIn table exists after migration
    const activeCheckIn = await prisma.gymCheckIn.findFirst({
      where: {
        userId: user.id,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });

    if (!activeCheckIn) {
      return res.status(400).json({ error: 'No active check-in found' });
    }

    // Оновити check-in з часом виходу
    const checkOutTime = new Date();
    const duration = Math.floor(
      (checkOutTime.getTime() - activeCheckIn.checkInTime.getTime()) / 1000 / 60
    );

    // @ts-ignore - gymCheckIn table exists after migration
    const updatedCheckIn = await prisma.gymCheckIn.update({
      where: { id: activeCheckIn.id },
      data: {
        checkOutTime,
        duration,
      },
    });

    res.json({
      message: `Goodbye, ${user.name}! You stayed for ${duration} minutes.`,
      checkIn: updatedCheckIn,
    });
  } catch (error) {
    console.error('CheckOut error:', error);
    res.status(500).json({ error: 'Failed to check out' });
  }
};

// Отримати історію відвідувань користувача
export const getMyCheckIns = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { startDate, endDate, limit = '50' } = req.query;

    // Валідація дат
    const dateValidation = validateDateRange(startDate as string, endDate as string);
    if (!dateValidation.valid) {
      return res.status(400).json({ error: dateValidation.error });
    }

    const where: any = { userId };

    if (startDate || endDate) {
      where.checkInTime = {};
      if (startDate) where.checkInTime.gte = new Date(startDate as string);
      if (endDate) where.checkInTime.lte = new Date(endDate as string);
    }

    // @ts-ignore - gymCheckIn table exists after migration
    const checkIns = await prisma.gymCheckIn.findMany({
      where,
      orderBy: { checkInTime: 'desc' },
      take: parseInt(limit as string),
    });

    // Обчислити статистику
    const totalVisits = checkIns.length;
    const completedVisits = checkIns.filter((c: any) => c.checkOutTime !== null);
    const totalMinutes = completedVisits.reduce((sum: number, c: any) => sum + (c.duration || 0), 0);
    const averageDuration = completedVisits.length > 0 ? Math.floor(totalMinutes / completedVisits.length) : 0;

    res.json({
      checkIns,
      stats: {
        totalVisits,
        completedVisits: completedVisits.length,
        activeVisit: checkIns.find((c: any) => c.checkOutTime === null) || null,
        totalMinutes,
        averageDuration,
      },
    });
  } catch (error) {
    console.error('GetMyCheckIns error:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
};

// Отримати всі check-ins (тільки для адміністратора)
export const getAllCheckIns = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can view all check-ins' });
    }

    const { userId, startDate, endDate, limit = '100' } = req.query;

    const where: any = {};
    if (userId) where.userId = userId;

    if (startDate || endDate) {
      where.checkInTime = {};
      if (startDate) where.checkInTime.gte = new Date(startDate as string);
      if (endDate) where.checkInTime.lte = new Date(endDate as string);
    }

    // @ts-ignore - gymCheckIn table exists after migration
    const checkIns = await prisma.gymCheckIn.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            membershipType: true,
          },
        },
      },
      orderBy: { checkInTime: 'desc' },
      take: parseInt(limit as string),
    });

    // Знайти активні check-ins
    const activeCheckIns = checkIns.filter((c: any) => c.checkOutTime === null);

    res.json({
      checkIns,
      total: checkIns.length,
      activeCount: activeCheckIns.length,
      activeCheckIns,
    });
  } catch (error) {
    console.error('GetAllCheckIns error:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
};

// Отримати статистику відвідувань
export const getCheckInStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Якщо ADMIN і передав userId в query - використати його, інакше свій
    const userId = (req.userRole === 'ADMIN' && req.query.userId) 
      ? req.query.userId as string 
      : req.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Статистика за тиждень
    // @ts-ignore - gymCheckIn table exists after migration
    const weekCheckIns = await prisma.gymCheckIn.findMany({
      where: {
        userId,
        checkInTime: { gte: startOfWeek },
      },
    });

    // Статистика за місяць
    // @ts-ignore - gymCheckIn table exists after migration
    const monthCheckIns = await prisma.gymCheckIn.findMany({
      where: {
        userId,
        checkInTime: { gte: startOfMonth },
      },
    });

    // Загальна статистика
    // @ts-ignore - gymCheckIn table exists after migration
    const allCheckIns = await prisma.gymCheckIn.findMany({
      where: { userId },
    });

    const calculateStats = (checkIns: any[]) => {
      const completed = checkIns.filter((c) => c.checkOutTime !== null);
      const totalMinutes = completed.reduce((sum, c) => sum + (c.duration || 0), 0);
      return {
        visits: checkIns.length,
        completedVisits: completed.length,
        totalMinutes,
        averageDuration: completed.length > 0 ? Math.floor(totalMinutes / completed.length) : 0,
      };
    };

    res.json({
      week: calculateStats(weekCheckIns),
      month: calculateStats(monthCheckIns),
      total: calculateStats(allCheckIns),
      activeCheckIn: allCheckIns.find((c: any) => c.checkOutTime === null) || null,
    });
  } catch (error) {
    console.error('GetCheckInStats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

// NFC Check-in endpoint
export const nfcCheckIn = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { nfcTag } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!nfcTag || typeof nfcTag !== 'string') {
      return res.status(400).json({ error: 'NFC tag is required' });
    }

    // Знайти користувача
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, membershipType: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Перевірити чи є активний check-in без check-out
    // @ts-ignore - gymCheckIn table exists after migration
    const activeCheckIn = await prisma.gymCheckIn.findFirst({
      where: {
        userId: user.id,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });

    if (activeCheckIn) {
      return res.status(400).json({
        error: 'Ви вже в залі',
        checkIn: activeCheckIn,
      });
    }

    // Створити новий check-in
    // @ts-ignore - gymCheckIn table exists after migration
    const checkIn = await prisma.gymCheckIn.create({
      data: {
        userId: user.id,
        method: 'NFC',
      },
    });

    res.status(201).json({
      message: `Вітаємо, ${user.name}! Гарного тренування! 💪`,
      checkIn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        membershipType: user.membershipType,
      },
    });
  } catch (error) {
    console.error('NFC CheckIn error:', error);
    res.status(500).json({ error: 'Не вдалося зареєструвати вхід' });
  }
};

// NFC Check-out endpoint
export const nfcCheckOut = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { nfcTag } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!nfcTag || typeof nfcTag !== 'string') {
      return res.status(400).json({ error: 'NFC tag is required' });
    }

    // Знайти користувача
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Знайти активний check-in
    // @ts-ignore - gymCheckIn table exists after migration
    const activeCheckIn = await prisma.gymCheckIn.findFirst({
      where: {
        userId: user.id,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });

    if (!activeCheckIn) {
      return res.status(400).json({ error: 'Активного відвідування не знайдено' });
    }

    // Оновити check-in з часом виходу
    const checkOutTime = new Date();
    const duration = Math.floor(
      (checkOutTime.getTime() - activeCheckIn.checkInTime.getTime()) / 1000 / 60
    );

    // @ts-ignore - gymCheckIn table exists after migration
    const updatedCheckIn = await prisma.gymCheckIn.update({
      where: { id: activeCheckIn.id },
      data: {
        checkOutTime,
        duration,
      },
    });

    const hours = Math.floor(duration / 60);
    const mins = duration % 60;
    const durationText = hours > 0 ? `${hours}год ${mins}хв` : `${mins}хв`;

    res.json({
      message: `До побачення, ${user.name}! Ви тренувалися ${durationText}. Чудова робота! 🎉`,
      checkIn: updatedCheckIn,
    });
  } catch (error) {
    console.error('NFC CheckOut error:', error);
    res.status(500).json({ error: 'Не вдалося зареєструвати вихід' });
  }
};

// Тестовий режим: скинути активні check-in (тільки для тестування)
export const testResetCheckIn = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // @ts-ignore - gymCheckIn table exists after migration
    const activeCheckIn = await prisma.gymCheckIn.findFirst({
      where: {
        userId,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });

    if (!activeCheckIn) {
      return res.status(200).json({ message: 'Немає активних відвідувань' });
    }

    // Завершити активний check-in
    // @ts-ignore - gymCheckIn table exists after migration
    await prisma.gymCheckIn.update({
      where: { id: activeCheckIn.id },
      data: {
        checkOutTime: new Date(),
        duration: Math.floor(
          (new Date().getTime() - activeCheckIn.checkInTime.getTime()) / 1000 / 60
        ),
      },
    });

    res.json({ message: 'Активне відвідування завершено (тестовий режим)' });
  } catch (error) {
    console.error('Test Reset CheckIn error:', error);
    res.status(500).json({ error: 'Помилка тестового скидання' });
  }
};
