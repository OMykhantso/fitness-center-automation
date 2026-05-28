import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getMyQRCode,
  checkIn,
  checkOut,
  getMyCheckIns,
  getAllCheckIns,
  getCheckInStats,
  nfcCheckIn,
  nfcCheckOut,
  testResetCheckIn,
} from '../controllers/gymCheckIn';

const router = Router();

// Отримати мій QR-код
router.get('/qr-code', authenticate, getMyQRCode);

// Check-in через QR-код
router.post('/check-in', checkIn);

// Check-out через QR-код
router.post('/check-out', checkOut);

// Check-in через NFC
router.post('/nfc-check-in', authenticate, nfcCheckIn);

// Check-out через NFC
router.post('/nfc-check-out', authenticate, nfcCheckOut);

// Тестовий режим: скинути активний check-in
router.post('/test-reset', authenticate, testResetCheckIn);

// Отримати мої відвідування
router.get('/my-check-ins', authenticate, getMyCheckIns);

// Отримати статистику відвідувань
router.get('/stats', authenticate, getCheckInStats);

// Отримати всі check-ins (тільки для адміна)
router.get('/all', authenticate, getAllCheckIns);

export default router;
