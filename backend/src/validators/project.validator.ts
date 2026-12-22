import { ProjectStatus } from '@prisma/client';
import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
  description: z.string().trim().min(4, 'Description must be at least 4 characters').max(500),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.ACTIVE)
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
