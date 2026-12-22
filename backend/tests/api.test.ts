import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectStatus, Role, TicketPriority, TicketStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

// In-memory store backing Prisma mock so the integration test suite runs cleanly
// both with and without an active external Postgres daemon.
interface OrgRecord {
  id: string;
  name: string;
  slug: string;
  slaTargetHours: number;
  createdAt: Date;
}
interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  organizationId: string;
  createdAt: Date;
}
interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  organizationId: string;
  createdAt: Date;
}
interface TicketRecord {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  dueAt: Date;
  resolvedAt: Date | null;
  projectId: string;
  organizationId: string;
  assigneeId: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
interface AuditRecord {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
  organizationId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const { store, mockPrisma, resetSeq } = vi.hoisted(() => {
  const store = {
    orgs: [] as OrgRecord[],
    users: [] as UserRecord[],
    projects: [] as ProjectRecord[],
    tickets: [] as TicketRecord[],
    audits: [] as AuditRecord[]
  };

  let seq = 1;
  const resetSeq = () => {
    seq = 1;
  };
  const nextId = (prefix: string) => `${prefix}-${seq++}`;

  function hydrateTicket(ticket: TicketRecord) {
    const project = store.projects.find((p) => p.id === ticket.projectId);
    const assignee = ticket.assigneeId ? store.users.find((u) => u.id === ticket.assigneeId) : null;
    const createdBy = store.users.find((u) => u.id === ticket.createdById);
    return {
      ...ticket,
      project: project ? { id: project.id, name: project.name, status: project.status } : null,
      assignee: assignee
        ? { id: assignee.id, name: assignee.name, email: assignee.email, role: assignee.role }
        : null,
      createdBy: createdBy
        ? { id: createdBy.id, name: createdBy.name, email: createdBy.email, role: createdBy.role }
        : null
    };
  }

  function matchesTicketWhere(ticket: TicketRecord, where: Record<string, unknown> = {}) {
    if (where.id && ticket.id !== where.id) return false;
    if (where.organizationId && ticket.organizationId !== where.organizationId) return false;
    if (where.status && ticket.status !== where.status) return false;
    if (where.priority && ticket.priority !== where.priority) return false;
    if (where.projectId && ticket.projectId !== where.projectId) return false;
    if (Array.isArray(where.OR)) {
      const matched = where.OR.some((clause) => {
        const c = clause as Record<string, { contains?: string }>;
        if (c.title?.contains) {
          return ticket.title.toLowerCase().includes(c.title.contains.toLowerCase());
        }
        if (c.description?.contains) {
          return ticket.description.toLowerCase().includes(c.description.contains.toLowerCase());
        }
        return false;
      });
      if (!matched) return false;
    }
    return true;
  }

  const mockPrisma: Record<string, any> = {
    $queryRaw: vi.fn(async () => [{ '?column?': 1 }]),
    $disconnect: vi.fn(async () => undefined),
    $transaction: vi.fn(async (arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: typeof mockPrisma) => Promise<unknown>)(mockPrisma);
      }
      return Promise.all(arg as Promise<unknown>[]);
    }),
    organization: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; slug?: string } }) => {
        return (
          store.orgs.find((o) => (where.id ? o.id === where.id : o.slug === where.slug)) ?? null
        );
      }),
      create: vi.fn(async ({ data }: { data: { name: string; slug: string; slaTargetHours?: number } }) => {
        const org: OrgRecord = {
          id: nextId('org'),
          name: data.name,
          slug: data.slug,
          slaTargetHours: data.slaTargetHours ?? 24,
          createdAt: new Date()
        };
        store.orgs.push(org);
        return org;
      })
    },
    user: {
      findUnique: vi.fn(async ({ where, include }: any) => {
        const user = store.users.find((u) => (where.id ? u.id === where.id : u.email === where.email));
        if (!user) return null;
        if (include?.organization) {
          const organization = store.orgs.find((o) => o.id === user.organizationId)!;
          return { ...user, organization };
        }
        return user;
      }),
      findFirst: vi.fn(async ({ where, include }: any) => {
        const user = store.users.find(
          (u) => u.id === where.id && (!where.organizationId || u.organizationId === where.organizationId)
        );
        if (!user) return null;
        if (include?.organization) {
          const organization = store.orgs.find((o) => o.id === user.organizationId)!;
          return { ...user, organization };
        }
        return user;
      }),
      findMany: vi.fn(async ({ where }: any) => {
        return store.users
          .filter((u) => !where?.organizationId || u.organizationId === where.organizationId)
          .map(({ id, name, email, role }) => ({ id, name, email, role }));
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const user: UserRecord = {
          id: nextId('user'),
          email: data.email,
          passwordHash: data.passwordHash,
          name: data.name,
          role: data.role,
          organizationId: data.organizationId,
          createdAt: new Date()
        };
        store.users.push(user);
        if (include?.organization) {
          const organization = store.orgs.find((o) => o.id === user.organizationId)!;
          return { ...user, organization };
        }
        return user;
      })
    },
    project: {
      findMany: vi.fn(async ({ where, include }: any) => {
        return store.projects
          .filter((p) => !where?.organizationId || p.organizationId === where.organizationId)
          .map((project) => ({
            ...project,
            ...(include?.tickets
              ? {
                  tickets: store.tickets
                    .filter((t) => t.projectId === project.id)
                    .map((t) => ({ status: t.status, dueAt: t.dueAt }))
                }
              : {})
          }));
      }),
      findFirst: vi.fn(async ({ where }: any) => {
        return (
          store.projects.find(
            (p) => p.id === where.id && (!where.organizationId || p.organizationId === where.organizationId)
          ) ?? null
        );
      }),
      create: vi.fn(async ({ data }: any) => {
        const project: ProjectRecord = {
          id: nextId('proj'),
          name: data.name,
          description: data.description,
          status: data.status,
          organizationId: data.organizationId,
          createdAt: new Date()
        };
        store.projects.push(project);
        return project;
      })
    },
    ticket: {
      findMany: vi.fn(async ({ where, include, skip = 0, take }: any) => {
        const matched = store.tickets.filter((t) => matchesTicketWhere(t, where));
        const sliced = take !== undefined ? matched.slice(skip, skip + take) : matched;
        return sliced.map((t) => (include ? hydrateTicket(t) : t));
      }),
      count: vi.fn(async ({ where }: any) => {
        return store.tickets.filter((t) => matchesTicketWhere(t, where)).length;
      }),
      findFirst: vi.fn(async ({ where }: any) => {
        const found = store.tickets.find((t) => matchesTicketWhere(t, where));
        return found ? { ...found } : null;
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const now = new Date();
        const ticket: TicketRecord = {
          id: nextId('tkt'),
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: data.status,
          dueAt: data.dueAt,
          resolvedAt: null,
          projectId: data.projectId,
          organizationId: data.organizationId,
          assigneeId: data.assigneeId ?? null,
          createdById: data.createdById,
          createdAt: now,
          updatedAt: now
        };
        store.tickets.push(ticket);
        return include ? hydrateTicket(ticket) : ticket;
      }),
      update: vi.fn(async ({ where, data, include }: any) => {
        const ticket = store.tickets.find((t) => t.id === where.id);
        if (!ticket) throw new Error('Ticket not found');
        Object.assign(ticket, data, { updatedAt: new Date() });
        return include ? hydrateTicket(ticket) : ticket;
      })
    },
    auditLog: {
      create: vi.fn(async ({ data }: any) => {
        const record: AuditRecord = {
          id: nextId('aud'),
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId,
          actorId: data.actorId,
          organizationId: data.organizationId,
          metadata: data.metadata,
          createdAt: new Date()
        };
        store.audits.unshift(record);
        return record;
      }),
      findMany: vi.fn(async ({ where, take = 25, include }: any) => {
        return store.audits
          .filter((a) => !where?.organizationId || a.organizationId === where.organizationId)
          .slice(0, take)
          .map((a) => {
            if (!include?.actor) return a;
            const actor = store.users.find((u) => u.id === a.actorId);
            return {
              ...a,
              actor: actor
                ? { id: actor.id, name: actor.name, email: actor.email, role: actor.role }
                : null
            };
          });
      })
    }
  };

  return { store, mockPrisma, resetSeq };
});

vi.mock('../src/lib/prisma', () => ({ prisma: mockPrisma }));

import app from '../src/app';

const DEMO_PASSWORD = 'Password123!';

describe('ClientPulse API Integration Tests', () => {
  beforeEach(async () => {
    store.orgs = [];
    store.users = [];
    store.projects = [];
    store.tickets = [];
    store.audits = [];
    resetSeq();
    vi.clearAllMocks();

    const hash = await bcrypt.hash(DEMO_PASSWORD, 4);
    const now = Date.now();

    store.orgs.push(
      {
        id: 'org-acme',
        name: 'Acme FinTech',
        slug: 'acme-fintech',
        slaTargetHours: 24,
        createdAt: new Date(now - 48 * 3600_000)
      },
      {
        id: 'org-nova',
        name: 'Nova EdTech',
        slug: 'nova-edtech',
        slaTargetHours: 16,
        createdAt: new Date(now - 48 * 3600_000)
      }
    );

    store.users.push(
      {
        id: 'user-admin',
        email: 'admin@clientpulse.io',
        passwordHash: hash,
        name: 'Elena Vance',
        role: Role.ADMIN,
        organizationId: 'org-acme',
        createdAt: new Date()
      },
      {
        id: 'user-manager',
        email: 'manager@clientpulse.io',
        passwordHash: hash,
        name: 'Marcus Chen',
        role: Role.MANAGER,
        organizationId: 'org-acme',
        createdAt: new Date()
      },
      {
        id: 'user-client',
        email: 'client@clientpulse.io',
        passwordHash: hash,
        name: 'Sarah Jenkins',
        role: Role.CLIENT,
        organizationId: 'org-acme',
        createdAt: new Date()
      }
    );

    store.projects.push(
      {
        id: 'proj-acme-1',
        name: 'Core Payments Gateway',
        description: 'Payment processing service',
        status: ProjectStatus.ACTIVE,
        organizationId: 'org-acme',
        createdAt: new Date()
      },
      {
        id: 'proj-nova-1',
        name: 'Campus LMS',
        description: 'Other tenant project',
        status: ProjectStatus.ACTIVE,
        organizationId: 'org-nova',
        createdAt: new Date()
      }
    );

    store.tickets.push(
      {
        id: 'tkt-1',
        title: 'Webhook timeout',
        description: 'Intermittent 502 error',
        priority: TicketPriority.CRITICAL,
        status: TicketStatus.BREACHED,
        dueAt: new Date(now - 5 * 3600_000),
        resolvedAt: null,
        projectId: 'proj-acme-1',
        organizationId: 'org-acme',
        assigneeId: 'user-manager',
        createdById: 'user-client',
        createdAt: new Date(now - 12 * 3600_000),
        updatedAt: new Date(now - 5 * 3600_000)
      },
      {
        id: 'tkt-2',
        title: 'SSL renewal completed',
        description: 'Staging cert renewed',
        priority: TicketPriority.HIGH,
        status: TicketStatus.RESOLVED,
        dueAt: new Date(now - 2 * 3600_000),
        resolvedAt: new Date(now - 4 * 3600_000),
        projectId: 'proj-acme-1',
        organizationId: 'org-acme',
        assigneeId: 'user-admin',
        createdById: 'user-admin',
        createdAt: new Date(now - 8 * 3600_000),
        updatedAt: new Date(now - 4 * 3600_000)
      },
      {
        id: 'tkt-nova',
        title: 'Isolated tenant ticket',
        description: 'Must never leak to Acme',
        priority: TicketPriority.MEDIUM,
        status: TicketStatus.OPEN,
        dueAt: new Date(now + 12 * 3600_000),
        resolvedAt: null,
        projectId: 'proj-nova-1',
        organizationId: 'org-nova',
        assigneeId: null,
        createdById: 'user-admin',
        createdAt: new Date(now - 1 * 3600_000),
        updatedAt: new Date(now - 1 * 3600_000)
      }
    );
  });

  async function loginAs(email: string) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: DEMO_PASSWORD });
    return { res, cookie: res.headers['set-cookie'] };
  }

  it('GET /api/health returns 200 with connected database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('POST /api/auth/login sets an HttpOnly SameSite=Lax cookie and returns user without hash', async () => {
    const { res, cookie } = await loginAs('admin@clientpulse.io');
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('admin@clientpulse.io');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(cookie).toBeDefined();
    const rawCookie = Array.isArray(cookie) ? cookie[0] : cookie;
    expect(rawCookie).toContain('cp_token=');
    expect(rawCookie).toContain('HttpOnly');
    expect(rawCookie).toContain('SameSite=Lax');

    const meRes = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('ADMIN');
  });

  it('blocks unauthenticated requests with 401', async () => {
    const endpoints = [
      request(app).get('/api/auth/me'),
      request(app).get('/api/projects'),
      request(app).get('/api/tickets'),
      request(app).get('/api/analytics/sla'),
      request(app).get('/api/audit-logs')
    ];

    const responses = await Promise.all(endpoints);
    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it('enforces 403 RBAC blocks for CLIENT role on privileged endpoints', async () => {
    const { cookie } = await loginAs('client@clientpulse.io');

    const createProjectRes = await request(app)
      .post('/api/projects')
      .set('Cookie', cookie)
      .send({ name: 'Unauthorized Project', description: 'Should be blocked' });
    expect(createProjectRes.status).toBe(403);

    const updateStatusRes = await request(app)
      .patch('/api/tickets/tkt-1/status')
      .set('Cookie', cookie)
      .send({ status: 'RESOLVED' });
    expect(updateStatusRes.status).toBe(403);

    const auditLogsRes = await request(app)
      .get('/api/audit-logs')
      .set('Cookie', cookie);
    expect(auditLogsRes.status).toBe(403);
  });

  it('creates a ticket with computed SLA dueAt and writes AuditLog atomically', async () => {
    const { cookie } = await loginAs('client@clientpulse.io');

    const before = Date.now();
    const res = await request(app)
      .post('/api/tickets')
      .set('Cookie', cookie)
      .send({
        title: 'API rate limit mismatch',
        description: 'Production keys are throttling at 100 req/min instead of 300.',
        priority: 'CRITICAL',
        projectId: 'proj-acme-1'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.organizationId).toBe('org-acme');

    // CRITICAL on 24h org SLA => 6 hours from creation
    const dueMs = new Date(res.body.data.dueAt).getTime();
    const diffHours = (dueMs - before) / 3600_000;
    expect(diffHours).toBeGreaterThan(5.9);
    expect(diffHours).toBeLessThan(6.1);

    // Atomic audit log created inside $transaction
    expect(mockPrisma.$transaction).toHaveBeenCalled();
    expect(store.audits.length).toBe(1);
    expect(store.audits[0].action).toBe('TICKET_CREATED');
    expect(store.audits[0].entityId).toBe(res.body.data.id);
    expect(store.audits[0].organizationId).toBe('org-acme');
  });

  it('prevents cross-tenant ticket creation against another organization project', async () => {
    const { cookie } = await loginAs('admin@clientpulse.io');
    const res = await request(app)
      .post('/api/tickets')
      .set('Cookie', cookie)
      .send({
        title: 'Cross tenant probe',
        description: 'Attempting to attach ticket to Nova project',
        priority: 'LOW',
        projectId: 'proj-nova-1'
      });

    expect(res.status).toBe(404);
  });

  it('updates ticket status, sets resolvedAt, and records AuditLog for MANAGER', async () => {
    const { cookie } = await loginAs('manager@clientpulse.io');

    const res = await request(app)
      .patch('/api/tickets/tkt-1/status')
      .set('Cookie', cookie)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('RESOLVED');
    expect(res.body.data.resolvedAt).toBeTruthy();

    const auditRes = await request(app).get('/api/audit-logs').set('Cookie', cookie);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data[0].action).toBe('TICKET_STATUS_UPDATED');
    expect(auditRes.body.data[0].metadata.fromStatus).toBe('BREACHED');
    expect(auditRes.body.data[0].metadata.toStatus).toBe('RESOLVED');
  });

  it('computes tenant-scoped SLA analytics accurately', async () => {
    const { cookie } = await loginAs('admin@clientpulse.io');

    const res = await request(app).get('/api/analytics/sla').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2); // Excludes tkt-nova
    expect(res.body.breached).toBe(1);
    expect(res.body.resolved).toBe(1);
    expect(res.body.slaCompliancePercent).toBe(50);
    expect(res.body.avgResolutionHours).toBe(4);
    expect(res.body.priorityBreakdown).toHaveLength(4);
  });
});
