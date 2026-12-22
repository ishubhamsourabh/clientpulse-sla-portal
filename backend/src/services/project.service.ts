import { prisma } from '../lib/prisma';
import { AuthUser } from '../types/express';
import { CreateProjectInput } from '../validators/project.validator';

export async function listProjects(organizationId: string) {
  const projects = await prisma.project.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
    include: {
      tickets: {
        select: {
          status: true,
          dueAt: true
        }
      }
    }
  });

  const now = Date.now();
  return projects.map(({ tickets, ...project }) => {
    const openCount = tickets.filter(
      (ticket) => ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS'
    ).length;
    const breachedCount = tickets.filter(
      (ticket) =>
        ticket.status === 'BREACHED' ||
        ((ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS') && ticket.dueAt.getTime() < now)
    ).length;
    const resolvedCount = tickets.filter((ticket) => ticket.status === 'RESOLVED').length;

    return {
      ...project,
      stats: {
        totalTickets: tickets.length,
        openTickets: openCount,
        breachedTickets: breachedCount,
        resolvedTickets: resolvedCount
      }
    };
  });
}

export async function createProject(actor: AuthUser, input: CreateProjectInput) {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name: input.name,
        description: input.description,
        status: input.status,
        organizationId: actor.organizationId
      }
    });

    await tx.auditLog.create({
      data: {
        action: 'PROJECT_CREATED',
        entityType: 'Project',
        entityId: project.id,
        actorId: actor.userId,
        organizationId: actor.organizationId,
        metadata: {
          name: project.name,
          status: project.status
        }
      }
    });

    return project;
  });
}
