import { Router } from 'express';
import { aiChat } from '../controllers/ai';

const router = Router();

router.post('/chat', aiChat);

export default router;
