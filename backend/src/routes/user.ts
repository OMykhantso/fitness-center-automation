import { Router } from 'express';
import { getProfile, updateProfile, getAllUsers, updateUserRole, deleteUser, updateUserById } from '../controllers/user';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.get('/', authenticate, authorize(['ADMIN']), getAllUsers);
router.put('/role', authenticate, authorize(['ADMIN']), updateUserRole);
router.put('/:id', authenticate, authorize(['ADMIN']), updateUserById);
router.delete('/:id', authenticate, authorize(['ADMIN']), deleteUser);
export default router;
