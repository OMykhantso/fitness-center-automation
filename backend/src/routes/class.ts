import { Router } from 'express';
import { getClasses, getClass, createClass, updateClass, deleteClass } from '../controllers/class';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', getClasses);
router.get('/:id', getClass);
router.post('/', authenticate, createClass);
router.put('/:id', authenticate, updateClass);
router.delete('/:id', authenticate, deleteClass);

export default router;
