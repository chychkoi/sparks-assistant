import { Router } from 'express';
import * as resumeController from '../controllers/resumeController.js';
import { authenticateToken, requireApproved } from '../middleware/auth.js';
import { uploadResume } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.use(authenticateToken, requireApproved);

router.post('/upload', uploadLimiter, uploadResume, asyncHandler(resumeController.upload));
router.get('/', asyncHandler(resumeController.list));
router.patch('/:id/activate', asyncHandler(resumeController.activate));
router.delete('/:id', asyncHandler(resumeController.remove));
router.get('/:id/download', asyncHandler(resumeController.download));

export default router;
