import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboard';
import { authenticateToken, isAdmin } from '../middleware/auth';

const router = Router();

router.get('/stats', authenticateToken, isAdmin, getDashboardStats);

export default router;
