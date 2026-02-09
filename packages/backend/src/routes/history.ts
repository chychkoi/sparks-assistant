import { Router } from 'express';
import * as historyController from '../controllers/historyController.js';
import { authenticateToken, requireApproved } from '../middleware/auth.js';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.use(authenticateToken, requireApproved);

router.get('/generations', asyncHandler(historyController.listGenerations));
router.get('/generations/:id', asyncHandler(historyController.getGeneration));

export default router;
