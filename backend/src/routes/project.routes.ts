import { Router } from 'express';
import { Role } from '@prisma/client';
import * as projectController from '../controllers/project.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createProjectSchema } from '../validators/project.validator';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(projectController.getProjects));
router.post(
  '/',
  requireRole(Role.ADMIN, Role.MANAGER),
  validate(createProjectSchema),
  asyncHandler(projectController.createProject)
);

export default router;
