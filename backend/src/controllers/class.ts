import { Response } from 'express';
import { prisma } from '../server';
import { AuthenticatedRequest } from '../types';

const resolveTrainerByName = async (instructor: string) => {
  const normalized = instructor.trim().toLowerCase();
  if (!normalized) return null;

  const trainer = await prisma.user.findFirst({
    where: {
      role: 'TRAINER',
      name: { equals: instructor.trim(), mode: 'insensitive' },
    },
    select: { id: true },
  });

  return trainer?.id ?? null;
};

export const getClasses = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [classes, bookings] = await prisma.$transaction([
      prisma.class.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.booking.findMany({
        where: {
          status: 'CONFIRMED',
        },
        select: { classId: true },
      }),
    ]);

    const enrolledMap = new Map<string, number>();
    bookings.forEach((booking) => {
      enrolledMap.set(booking.classId, (enrolledMap.get(booking.classId) || 0) + 1);
    });

    const classesWithActualEnrollment = classes.map((classItem) => ({
      ...classItem,
      enrolled: enrolledMap.get(classItem.id) ?? classItem.enrolled ?? 0,
    }));

    res.json({ classes: classesWithActualEnrollment, total: classesWithActualEnrollment.length });
  } catch (error) {
    console.error('GetClasses error:', error);
    res.status(500).json({ error: 'Failed to fetch classes' });
  }
};

export const getClass = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const classData = await prisma.class.findUnique({
      where: { id },
    });

    if (!classData) {
      return res.status(404).json({ error: 'Class not found' });
    }

    res.json({ class: classData });
  } catch (error) {
    console.error('GetClass error:', error);
    res.status(500).json({ error: 'Failed to fetch class' });
  }
};

export const createClass = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can create classes' });
    }

    const { name, description, instructor, level, schedule, time, duration, capacity, price } = req.body;
    const normalizedInstructor = String(instructor || '').trim();

    if (!name || !normalizedInstructor || !schedule) {
      return res.status(400).json({ error: 'Name, instructor, and schedule are required' });
    }

    const classData = await prisma.class.create({
      data: {
        name,
        description,
        instructor: normalizedInstructor,
        trainerId: await resolveTrainerByName(normalizedInstructor),
        level: level || 'Beginner',
        schedule,
        time: time || '09:00',
        duration: Number(duration) || 60,
        capacity: capacity || 20,
        price,
      } as any,
    });

    res.status(201).json({ message: 'Class created', class: classData });
  } catch (error) {
    console.error('CreateClass error:', error);
    res.status(500).json({ error: 'Failed to create class' });
  }
};

export const updateClass = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can update classes' });
    }

    const { id } = req.params;
    const { name, description, instructor, level, schedule, time, duration, capacity, price } = req.body;
    const normalizedInstructor = instructor !== undefined ? String(instructor).trim() : undefined;

    const classData = await prisma.class.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description && { description }),
        ...(normalizedInstructor && { instructor: normalizedInstructor }),
        ...(normalizedInstructor && { trainerId: await resolveTrainerByName(normalizedInstructor) }),
        ...(level && { level }),
        ...(schedule && { schedule }),
        ...(time && { time }),
        ...(duration !== undefined && { duration: Number(duration) || 60 }),
        ...(capacity !== undefined && { capacity: Number(capacity) || 20 }),
        ...(price !== undefined && { price: Number(price) || 0 }),
      } as any,
    });

    res.json({ message: 'Class updated', class: classData });
  } catch (error) {
    console.error('UpdateClass error:', error);
    res.status(500).json({ error: 'Failed to update class' });
  }
};

export const deleteClass = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can delete classes' });
    }

    const { id } = req.params;

    await prisma.class.delete({
      where: { id },
    });

    res.json({ message: 'Class deleted' });
  } catch (error) {
    console.error('DeleteClass error:', error);
    res.status(500).json({ error: 'Failed to delete class' });
  }
};
