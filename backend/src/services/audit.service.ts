import { prisma } from '../lib/prisma';

export async function listAuditLogs(organizationId: string, limit: number = 25) {
  const safeLimit = Math.min(Math.max(1, limit), 100);
  return prisma.auditLog.findMany({
    where: { organizationId },
    take: safeLimit,
    orderBy: { createdAt: 'desc' },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true
        }
      }
    }
  });
}
