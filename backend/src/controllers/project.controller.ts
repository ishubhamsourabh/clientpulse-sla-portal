import { Request, Response } from 'express';
import * as projectService from '../services/project.service';
import { CreateProjectInput } from '../validators/project.validator';

export async function getProjects(req: Request, res: Response): Promise<void> {
  const projects = await projectService.listProjects(req.user!.organizationId);
  res.status(200).json({ data: projects });
}

export async function createProject(req: Request, res: Response): Promise<void> {
  const project = await projectService.createProject(req.user!, req.body as CreateProjectInput);
  res.status(201).json({ data: project });
}
