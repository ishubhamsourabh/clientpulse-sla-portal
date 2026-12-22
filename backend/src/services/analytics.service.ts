import { TicketPriority } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { isTicketBreached, roundToOneDecimal, roundToTwoDecimals } from '../lib/sla';

const PRIORITIES: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export async function getSlaAnalytics(organizationId: string) {
  const [organization, tickets] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, slaTargetHours: true }
    }),
    prisma.ticket.findMany({
      where: { organizationId },
      select: {
        id: true,
        priority: true,
        status: true,
        dueAt: true,
        resolvedAt: true,
        createdAt: true
      }
    })
  ]);

  const now = new Date();
  const total = tickets.length;
  const open = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgress = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolved = tickets.filter((t) => t.status === 'RESOLVED').length;

  const breached = tickets.filter((t) => isTicketBreached(t, now)).length;
  const slaCompliancePercent =
    total === 0 ? 100 : roundToOneDecimal(((total - breached) / total) * 100);

  const resolvedWithDuration = tickets.filter((t) => t.status === 'RESOLVED' && t.resolvedAt);
  const avgResolutionHours =
    resolvedWithDuration.length === 0
      ? 0
      : roundToTwoDecimals(
          resolvedWithDuration.reduce((sum, ticket) => {
            const diffMs = Math.max(0, ticket.resolvedAt!.getTime() - ticket.createdAt.getTime());
            return sum + diffMs / (1000 * 60 * 60);
          }, 0) / resolvedWithDuration.length
        );

  const priorityBreakdown = PRIORITIES.map((priority) => {
    const group = tickets.filter((t) => t.priority === priority);
    const groupBreached = group.filter((t) => isTicketBreached(t, now)).length;
    const groupResolved = group.filter((t) => t.status === 'RESOLVED').length;
    return {
      priority,
      total: group.length,
      open: group.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length,
      resolved: groupResolved,
      breached: groupBreached
    };
  });

  return {
    organization,
    total,
    open,
    inProgress,
    resolved,
    breached,
    slaCompliancePercent,
    avgResolutionHours,
    priorityBreakdown
  };
}
