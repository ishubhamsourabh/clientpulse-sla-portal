import { Request, Response } from 'express';
import * as auditService from '../services/audit.service';

export async function getAuditLogs(req: Request, res: Response): Promise<void> {
  const rawLimit = Number(req.query.limit ?? 25);
  const limit = Number.isFinite(rawLimit) ? rawLimit : 25;
  const logs = await auditService.listAuditLogs(req.user!.organizationId, limit);
  res.status(200).json({ data: logs });
}
