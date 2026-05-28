import { Response } from 'express';
import { prisma } from '../server';
import { AuthenticatedRequest } from '../types';
import { sendBookingConfirmation } from '../utils/email';

const parseDateOnly = (input: string): Date | null => {
  const value = String(input).trim();

  const ddmmyyyy = /^(\d{2})\.(\d{2})\.(\d{4})$/;
  const ddMatch = value.match(ddmmyyyy);
  if (ddMatch) {
    const day = Number(ddMatch[1]);
    const month = Number(ddMatch[2]);
    const year = Number(ddMatch[3]);
    const date = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
      return date;
    }
    return null;
  }

  const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})$/;
  const isoMatch = value.match(yyyymmdd);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
      return date;
    }
    return null;
  }

  const fallback = new Date(value);
  if (isNaN(fallback.getTime())) return null;
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 12, 0, 0, 0);
};

export const createBooking = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { classId, date } = req.body;

    if (!classId || !date) {
      return res.status(400).json({ error: 'Class ID and date are required' });
    }

    const parsedDate = parseDateOnly(date);
    if (!parsedDate) {
      return res.status(400).json({ error: 'Invalid date format. Use DD.MM.YYYY or YYYY-MM-DD' });
    }

    // Check if class exists
    const classData = await prisma.class.findUnique({ where: { id: classId } });
    if (!classData) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Validate weekday against class schedule if weekdays are specified
    const dayRegex = /Пн|Вт|Ср|Чт|Пт|Сб|Нд/g;
    const scheduleDays = (classData.schedule?.match(dayRegex) || []) as string[];
    if (scheduleDays.length > 0) {
      const weekdayMap = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;
      const bookingWeekday = weekdayMap[parsedDate.getDay()];
      if (!scheduleDays.includes(bookingWeekday)) {
        return res.status(400).json({
          error: `Для заняття доступні дні: ${scheduleDays.join(', ')}. Ви обрали: ${bookingWeekday}.`,
        });
      }
    }

    // Check if user already booked this class on this date
    const existingBooking = await prisma.booking.findUnique({
      where: {
        userId_classId_date: {
          userId: req.userId,
          classId,
          date: parsedDate,
        },
      },
    });

    if (existingBooking) {
      return res.status(409).json({ error: 'You already booked this class on this date' });
    }

    const bookingsForDate = await prisma.booking.count({
      where: {
        classId,
        date: parsedDate,
        status: 'CONFIRMED',
      },
    });

    if (bookingsForDate >= classData.capacity) {
      return res.status(409).json({ error: 'На цю дату більше немає вільних місць' });
    }

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          userId: req.userId,
          classId,
          date: parsedDate,
          status: 'CONFIRMED',
        },
      });

      await tx.class.update({
        where: { id: classId },
        data: { enrolled: { increment: 1 } },
      });

      return created;
    });

    // Send email confirmation (non-blocking)
    prisma.user.findUnique({ where: { id: req.userId } }).then((u) => {
      if (u?.email) {
        sendBookingConfirmation({
          to: u.email,
          userName: u.name || u.email,
          className: classData.name,
          date: parsedDate.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }),
        });
      }
    });

    res.status(201).json({ message: 'Booking created', booking });
  } catch (error) {
    console.error('CreateBooking error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
};

export const getMyBookings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: req.userId },
      include: { class: true },
      orderBy: { date: 'desc' },
    });

    res.json({ bookings, total: bookings.length });
  } catch (error) {
    console.error('GetMyBookings error:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
};

export const getBookings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can access this' });
    }

    const bookings = await prisma.booking.findMany({
      include: { user: true, class: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ bookings, total: bookings.length });
  } catch (error) {
    console.error('GetBookings error:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
};

export const updateBooking = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { date, status } = req.body;

    let normalizedDate: Date | undefined;
    if (date) {
      normalizedDate = parseDateOnly(String(date));
      if (!normalizedDate) {
        return res.status(400).json({ error: 'Invalid date format. Use DD.MM.YYYY or YYYY-MM-DD' });
      }
    }

    // Check ownership
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || (booking.userId !== req.userId && req.userRole !== 'ADMIN')) {
      return res.status(403).json({ error: 'You can only update your own bookings' });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        ...(normalizedDate && { date: normalizedDate }),
        ...(status && { status }),
      },
    });

    res.json({ message: 'Booking updated', booking: updated });
  } catch (error) {
    console.error('UpdateBooking error:', error);
    res.status(500).json({ error: 'Failed to update booking' });
  }
};

export const cancelBooking = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Check ownership
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking || (booking.userId !== req.userId && req.userRole !== 'ADMIN')) {
      return res.status(403).json({ error: 'You can only cancel your own bookings' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.booking.delete({
        where: { id },
      });

      if (booking.status === 'CONFIRMED') {
        const classData = await tx.class.findUnique({
          where: { id: booking.classId },
          select: { enrolled: true },
        });

        if (classData && classData.enrolled > 0) {
          await tx.class.update({
            where: { id: booking.classId },
            data: { enrolled: { decrement: 1 } },
          });
        }
      }
    });

    res.json({ message: 'Booking cancelled' });
  } catch (error) {
    console.error('CancelBooking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
};
