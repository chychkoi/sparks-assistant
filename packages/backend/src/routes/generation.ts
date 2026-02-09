import { Router } from 'express';
import * as generationController from '../controllers/generationController.js';
import { authenticateToken, requireApproved } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generationLimiter } from '../middleware/rateLimiter.js';
import { generationRequestSchema } from '@sparks/shared';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.use(authenticateToken, requireApproved);

router.post('/', generationLimiter, validate(generationRequestSchema), asyncHandler(generationController.create));
router.get('/:id/status', asyncHandler(generationController.getStatus));
router.get('/:id/download/:format', asyncHandler(generationController.getDownloadLink));

export default router;
