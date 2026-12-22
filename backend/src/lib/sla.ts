import { TicketPriority, TicketStatus } from '@prisma/client';

/**
 * Multiplier applied to an organization's baseline `slaTargetHours`
 * to compute the response/resolution deadline for each ticket priority.
 */
export const PRIORITY_SLA_MULTIPLIER: Record<TicketPriority, number> = {
  CRITICAL: 0.25, // e.g. 6h for a 24h org target
  HIGH: 0.5,      // e.g. 12h
  MEDIUM: 1.0,    // e.g. 24h
  LOW: 2.0        // e.g. 48h
};

export function computeDueAt(
  priority: TicketPriority,
  orgSlaTargetHours: number,
  from: Date = new Date()
): Date {
  const multiplier = PRIORITY_SLA_MULTIPLIER[priority];
  const hours = Math.max(1, orgSlaTargetHours * multiplier);
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}

export function isTicketBreached(ticket: {
  status: TicketStatus;
  dueAt: Date;
  resolvedAt: Date | null;
}, now: Date = new Date()): boolean {
  if (ticket.status === 'BREACHED') {
    return true;
  }
  if (ticket.status === 'RESOLVED') {
    return ticket.resolvedAt ? ticket.resolvedAt.getTime() > ticket.dueAt.getTime() : false;
  }
  return ticket.dueAt.getTime() < now.getTime();
}

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}
