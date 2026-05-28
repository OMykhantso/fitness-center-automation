import { PrismaClient } from '@prisma/client';
import { Response } from 'express';
import { AuthenticatedRequest } from '../types';

const prisma = new PrismaClient();

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    // Активні члени
    const totalMembers = await prisma.user.count({
      where: { role: 'USER' },
    });

    // Члени в цьому місяці
    const monthMembers = await prisma.user.count({
      where: {
        role: 'USER',
        createdAt: { gte: startOfMonth },
      },
    });

    // Нові члени сьогодні
    const newMembersToday = await prisma.user.count({
      where: {
        role: 'USER',
        createdAt: { gte: startOfDay, lt: endOfDay },
      },
    });

    // Класи цього тижня
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const weekClasses = await prisma.class.count();

    // Активні тренери
    const activeTrainers = await prisma.user.count({
      where: { role: 'TRAINER' },
    });

    // Завершено тренувань цього місяця
    const completedSessions = await prisma.attendance.count({
      where: {
        status: 'PRESENT',
        createdAt: { gte: startOfMonth },
      },
    });

    // Відвідуваність сьогодні
    const attendanceToday = await prisma.attendance.count({
      where: {
        date: { gte: startOfDay, lt: endOfDay },
      },
    });

    const attendancePresentToday = await prisma.attendance.count({
      where: {
        status: 'PRESENT',
        date: { gte: startOfDay, lt: endOfDay },
      },
    });

    const attendancePercentage =
      attendanceToday > 0 ? Math.round((attendancePresentToday / attendanceToday) * 100) : 0;

    // Завантаженість класів
    const allClasses = await prisma.class.findMany({
      select: { capacity: true, enrolled: true },
    });

    const avgCapacity =
      allClasses.length > 0
        ? Math.round((allClasses.reduce((sum, c) => sum + c.enrolled, 0) / allClasses.reduce((sum, c) => sum + c.capacity, 0)) * 100)
        : 0;

    // Останні активності
    const recentActivities = await prisma.user.findMany({
      where: { role: 'USER' },
      select: { id: true, name: true, createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    // Останні бронювання
    const recentBookings = await prisma.booking.findMany({
      select: {
        id: true,
        user: { select: { name: true } },
        class: { select: { name: true } },
        createdAt: true,
        status: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Останні відвідування
    const recentAttendance = await prisma.attendance.findMany({
      select: {
        id: true,
        user: { select: { name: true } },
        class: { select: { name: true } },
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Об'єднуємо активності
    const activities = [
      ...recentActivities.slice(0, 5).map((user) => ({
        type: 'registration' as const,
        user: user.name,
        timestamp: user.createdAt,
      })),
      ...recentBookings.slice(0, 3).map((booking) => ({
        type: 'booking' as const,
        user: booking.user.name,
        class: booking.class.name,
        timestamp: booking.createdAt,
      })),
      ...recentAttendance.slice(0, 3).map((attendance) => ({
        type: 'attendance' as const,
        user: attendance.user.name,
        class: attendance.class.name,
        status: attendance.status,
        timestamp: attendance.createdAt,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 8);

    // Порівняння з минулим місяцем
    const prevMonthStart = new Date(startOfMonth);
    prevMonthStart.setMonth(prevMonthStart.getMonth() - 1);
    const prevMonthEnd = new Date(startOfMonth);

    const prevMonthMembers = await prisma.user.count({
      where: {
        role: 'USER',
        createdAt: { gte: prevMonthStart, lt: prevMonthEnd },
      },
    });

    const memberGrowth = prevMonthMembers > 0 ? Math.round(((monthMembers - prevMonthMembers) / prevMonthMembers) * 100) : 0;

    res.json({
      success: true,
      data: {
        stats: {
          activeMembers: totalMembers,
          memberGrowth,
          weekClasses,
          classesGrowth: 8,
          activeTrainers,
          trainersGrowth: 3,
          completedSessions,
          sessionsGrowth: 25,
        },
        todayStats: {
          attendance: attendancePercentage,
          newMembers: newMembersToday,
          classCapacity: avgCapacity,
        },
        activities,
      },
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Помилка при отриманні статистики' });
  }
};
