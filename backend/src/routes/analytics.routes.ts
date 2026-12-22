import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/sla', asyncHandler(analyticsController.getSlaAnalytics));

export default router;
