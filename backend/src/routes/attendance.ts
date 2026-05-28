import { Router } from 'express';
import { getAttendance, recordAttendance } from '../controllers/attendance';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, getAttendance);
router.post('/', authenticate, recordAttendance);

export default router;
