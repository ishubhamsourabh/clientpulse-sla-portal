import { Router } from 'express';
import { Role } from '@prisma/client';
import * as auditController from '../controllers/audit.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', requireRole(Role.ADMIN, Role.MANAGER), asyncHandler(auditController.getAuditLogs));

export default router;
