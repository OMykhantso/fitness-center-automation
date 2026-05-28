import { Router, Response } from 'express';
import { prisma } from '../server';
import { authenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/weights - Get all weight entries for current user
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Missing or invalid token' });
    }

    const weights = await prisma.weightEntry.findMany({
      where: { userId },
      orderBy: { date: 'desc' }
    });

    res.json(weights);
  } catch (error) {
    console.error('Error fetching weights:', error);
    res.status(500).json({ error: 'Failed to fetch weight entries' });
  }
});

// POST /api/weights - Create new weight entry
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Missing or invalid token' });
    }
    const { weight, date, note } = req.body;

    if (!weight) {
      return res.status(400).json({ error: 'Weight is required' });
    }

    const weightEntry = await prisma.weightEntry.create({
      data: {
        userId,
        weight: parseFloat(weight),
        date: date ? new Date(date) : new Date(),
        note: note || null
      }
    });

    res.status(201).json(weightEntry);
  } catch (error) {
    console.error('Error creating weight entry:', error);
    res.status(500).json({ error: 'Failed to create weight entry' });
  }
});

// DELETE /api/weights/:id - Delete weight entry
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Missing or invalid token' });
    }
    const { id } = req.params;

    // Check if weight entry belongs to user
    const weightEntry = await prisma.weightEntry.findUnique({
      where: { id }
    });

    if (!weightEntry) {
      return res.status(404).json({ error: 'Weight entry not found' });
    }

    if (weightEntry.userId !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.weightEntry.delete({
      where: { id }
    });

    res.json({ message: 'Weight entry deleted successfully' });
  } catch (error) {
    console.error('Error deleting weight entry:', error);
    res.status(500).json({ error: 'Failed to delete weight entry' });
  }
});

export default router;
