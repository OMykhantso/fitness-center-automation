import { Router, RequestHandler } from 'express';
import multer from 'multer';
import { analyzeNutrition } from '../controllers/nutrition';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// POST /api/nutrition/analyze — upload a food photo for AI analysis
router.post('/analyze', upload.single('image') as unknown as RequestHandler, analyzeNutrition as unknown as RequestHandler);

export default router;
