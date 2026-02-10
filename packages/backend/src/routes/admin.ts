import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserStatusSchema, resetPasswordSchema } from '@sparks/shared';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.use(authenticateToken, requireRole('ADMIN'));

router.get('/users', asyncHandler(adminController.listUsers));
router.get('/users/:id', asyncHandler(adminController.getUser));
router.patch('/users/:id/status', validate(updateUserStatusSchema), asyncHandler(adminController.updateUserStatus));
router.post('/users/:id/reset-password', validate(resetPasswordSchema), asyncHandler(adminController.resetUserPassword));
router.get('/analytics', asyncHandler(adminController.getAnalytics));

export default router;
