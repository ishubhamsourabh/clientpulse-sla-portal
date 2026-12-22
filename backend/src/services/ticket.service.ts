import { Prisma, TicketStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { computeDueAt } from '../lib/sla';
import { AppError } from '../middleware/errorHandler';
import { AuthUser } from '../types/express';
import {
  CreateTicketInput,
  ListTicketsQuery,
  UpdateTicketStatusInput
} from '../validators/ticket.validator';

const ticketInclude = {
  project: { select: { id: true, name: true, status: true } },
  assignee: { select: { id: true, name: true, email: true, role: true } },
  createdBy: { select: { id: true, name: true, email: true, role: true } }
} satisfies Prisma.TicketInclude;

export async function listTickets(organizationId: string, query: ListTicketsQuery) {
  const where: Prisma.TicketWhereInput = {
    organizationId
  };

  if (query.status) {
    where.status = query.status;
  }
  if (query.priority) {
    where.priority = query.priority;
  }
  if (query.projectId) {
    where.projectId = query.projectId;
  }
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } }
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [tickets, total] = await prisma.$transaction([
    prisma.ticket.findMany({
      where,
      include: ticketInclude,
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
      skip,
      take: query.limit
    }),
    prisma.ticket.count({ where })
  ]);

  return {
    data: tickets,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
}

export async function createTicket(actor: AuthUser, input: CreateTicketInput) {
  const org = await prisma.organization.findUnique({
    where: { id: actor.organizationId },
    select: { id: true, slaTargetHours: true }
  });

  if (!org) {
    throw new AppError(404, 'Organization not found');
  }

  // Strictly enforce tenant scoping for related entities
  const project = await prisma.project.findFirst({
    where: { id: input.projectId, organizationId: actor.organizationId },
    select: { id: true, name: true }
  });

  if (!project) {
    throw new AppError(404, 'Project not found in your organization');
  }

  if (input.assigneeId) {
    const assignee = await prisma.user.findFirst({
      where: { id: input.assigneeId, organizationId: actor.organizationId },
      select: { id: true }
    });
    if (!assignee) {
      throw new AppError(404, 'Assignee not found in your organization');
    }
  }

  const dueAt = computeDueAt(input.priority, org.slaTargetHours);

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.create({
      data: {
        title: input.title,
        description: input.description,
        priority: input.priority,
        status: TicketStatus.OPEN,
        dueAt,
        projectId: project.id,
        organizationId: actor.organizationId,
        assigneeId: input.assigneeId ?? null,
        createdById: actor.userId
      },
      include: ticketInclude
    });

    await tx.auditLog.create({
      data: {
        action: 'TICKET_CREATED',
        entityType: 'Ticket',
        entityId: ticket.id,
        actorId: actor.userId,
        organizationId: actor.organizationId,
        metadata: {
          title: ticket.title,
          priority: ticket.priority,
          projectId: project.id,
          projectName: project.name,
          dueAt: ticket.dueAt.toISOString()
        }
      }
    });

    return ticket;
  });
}

export async function updateTicketStatus(
  actor: AuthUser,
  ticketId: string,
  input: UpdateTicketStatusInput
) {
  const existing = await prisma.ticket.findFirst({
    where: { id: ticketId, organizationId: actor.organizationId },
    select: { id: true, title: true, status: true }
  });

  if (!existing) {
    throw new AppError(404, 'Ticket not found in your organization');
  }

  const resolvedAt = input.status === TicketStatus.RESOLVED ? new Date() : null;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.ticket.update({
      where: { id: existing.id },
      data: {
        status: input.status,
        resolvedAt
      },
      include: ticketInclude
    });

    await tx.auditLog.create({
      data: {
        action: 'TICKET_STATUS_UPDATED',
        entityType: 'Ticket',
        entityId: updated.id,
        actorId: actor.userId,
        organizationId: actor.organizationId,
        metadata: {
          title: updated.title,
          fromStatus: existing.status,
          toStatus: updated.status,
          resolvedAt: resolvedAt ? resolvedAt.toISOString() : null
        }
      }
    });

    return updated;
  });
}
