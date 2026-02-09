import { Router } from 'express';
import * as downloadController from '../controllers/downloadController.js';
import { asyncHandler } from './asyncHandler.js';

const router = Router();

router.get('/:token', asyncHandler(downloadController.downloadFile));

export default router;
