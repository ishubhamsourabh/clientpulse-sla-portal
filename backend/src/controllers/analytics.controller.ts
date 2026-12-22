import { Request, Response } from 'express';
import * as analyticsService from '../services/analytics.service';

export async function getSlaAnalytics(req: Request, res: Response): Promise<void> {
  const metrics = await analyticsService.getSlaAnalytics(req.user!.organizationId);
  res.status(200).json(metrics);
}
