import { Router } from 'express';
import * as healthController from '../controllers/health.controller';
import { asyncHandler } from '../lib/asyncHandler';

const router = Router();

router.get('/', asyncHandler(healthController.checkHealth));

export default router;
