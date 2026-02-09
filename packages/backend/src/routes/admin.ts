import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserStatusSchema } from '@sparks/shared';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.use(authenticateToken, requireRole('ADMIN'));

router.get('/users', asyncHandler(adminController.listUsers));
router.get('/users/:id', asyncHandler(adminController.getUser));
router.patch('/users/:id/status', validate(updateUserStatusSchema), asyncHandler(adminController.updateUserStatus));
router.get('/analytics', asyncHandler(adminController.getAnalytics));

export default router;
