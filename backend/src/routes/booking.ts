import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getBookings,
  updateBooking,
  cancelBooking,
} from '../controllers/booking';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createBooking);
router.get('/me', authenticate, getMyBookings);
router.get('/', authenticate, getBookings);
router.put('/:id', authenticate, updateBooking);
router.delete('/:id', authenticate, cancelBooking);

export default router;
