import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate } from '../middleware/auth';
import analyticsRoutes from './analytics.routes';
import auditRoutes from './audit.routes';
import authRoutes from './auth.routes';
import healthRoutes from './health.routes';
import projectRoutes from './project.routes';
import ticketRoutes from './ticket.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.get('/users', authenticate, asyncHandler(authController.listUsers));
router.use('/projects', projectRoutes);
router.use('/tickets', ticketRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/audit-logs', auditRoutes);

export default router;
