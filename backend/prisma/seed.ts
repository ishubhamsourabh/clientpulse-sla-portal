import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  ProjectStatus,
  Role,
  TicketPriority,
  TicketStatus
} from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

async function main() {
  console.log('Seeding ClientPulse database...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Organizations (2 tenants)
  const acmeOrg = await prisma.organization.upsert({
    where: { slug: 'acme-fintech' },
    update: { name: 'Acme FinTech', slaTargetHours: 24 },
    create: {
      name: 'Acme FinTech',
      slug: 'acme-fintech',
      slaTargetHours: 24
    }
  });

  const novaOrg = await prisma.organization.upsert({
    where: { slug: 'nova-edtech' },
    update: { name: 'Nova EdTech', slaTargetHours: 16 },
    create: {
      name: 'Nova EdTech',
      slug: 'nova-edtech',
      slaTargetHours: 16
    }
  });

  // 2. Demo Users (3 required Acme users + 1 Nova tenant user for isolation verification)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@clientpulse.io' },
    update: {
      name: 'Elena Vance',
      role: Role.ADMIN,
      organizationId: acmeOrg.id,
      passwordHash
    },
    create: {
      email: 'admin@clientpulse.io',
      name: 'Elena Vance',
      role: Role.ADMIN,
      organizationId: acmeOrg.id,
      passwordHash
    }
  });

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@clientpulse.io' },
    update: {
      name: 'Marcus Chen',
      role: Role.MANAGER,
      organizationId: acmeOrg.id,
      passwordHash
    },
    create: {
      email: 'manager@clientpulse.io',
      name: 'Marcus Chen',
      role: Role.MANAGER,
      organizationId: acmeOrg.id,
      passwordHash
    }
  });

  const clientUser = await prisma.user.upsert({
    where: { email: 'client@clientpulse.io' },
    update: {
      name: 'Sarah Jenkins',
      role: Role.CLIENT,
      organizationId: acmeOrg.id,
      passwordHash
    },
    create: {
      email: 'client@clientpulse.io',
      name: 'Sarah Jenkins',
      role: Role.CLIENT,
      organizationId: acmeOrg.id,
      passwordHash
    }
  });

  const novaAdmin = await prisma.user.upsert({
    where: { email: 'nova@clientpulse.io' },
    update: {
      name: 'David Patel',
      role: Role.ADMIN,
      organizationId: novaOrg.id,
      passwordHash
    },
    create: {
      email: 'nova@clientpulse.io',
      name: 'David Patel',
      role: Role.ADMIN,
      organizationId: novaOrg.id,
      passwordHash
    }
  });

  // 3. Projects (4 total: 3 Acme FinTech, 1 Nova EdTech)
  const projectDefs = [
    {
      id: 'proj-acme-payments',
      name: 'Core Payments Gateway',
      description: 'PCI-DSS compliant card processing, webhook delivery, and settlement pipelines.',
      status: ProjectStatus.ACTIVE,
      organizationId: acmeOrg.id
    },
    {
      id: 'proj-acme-portal',
      name: 'Client Onboarding Portal',
      description: 'Self-service KYB verification, SSO setup, and API key lifecycle management.',
      status: ProjectStatus.ACTIVE,
      organizationId: acmeOrg.id
    },
    {
      id: 'proj-acme-ledger',
      name: 'Compliance & Audit Ledger',
      description: 'Automated SOC 2 evidence exports, reconciliation reports, and retention rules.',
      status: ProjectStatus.ON_HOLD,
      organizationId: acmeOrg.id
    },
    {
      id: 'proj-nova-lms',
      name: 'Campus LMS Platform',
      description: 'Real-time video classrooms, grading workflows, and SIS integrations for Nova EdTech.',
      status: ProjectStatus.ACTIVE,
      organizationId: novaOrg.id
    }
  ];

  for (const project of projectDefs) {
    await prisma.project.upsert({
      where: { id: project.id },
      update: {
        name: project.name,
        description: project.description,
        status: project.status,
        organizationId: project.organizationId
      },
      create: project
    });
  }

  // 4. Tickets (16 total: 13 in Acme FinTech incl. 3 overdue/breached, 3 in Nova EdTech)
  const ticketDefs = [
    // Acme FinTech — 3 BREACHED / OVERDUE tickets
    {
      id: 'tkt-acme-01',
      title: 'ACH settlement webhook retrying with 502 timeouts',
      description: 'Production webhook endpoints returned intermittent 502 errors during the morning settlement batch.',
      priority: TicketPriority.CRITICAL,
      status: TicketStatus.BREACHED,
      dueAt: hoursFromNow(-10),
      resolvedAt: null,
      projectId: 'proj-acme-payments',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-18)
    },
    {
      id: 'tkt-acme-02',
      title: 'SAML SSO metadata refresh failed for EU subsidiary',
      description: 'Enterprise identity provider certificate rotation caused sign-in failures for Frankfurt analysts.',
      priority: TicketPriority.HIGH,
      status: TicketStatus.BREACHED,
      dueAt: hoursFromNow(-6),
      resolvedAt: null,
      projectId: 'proj-acme-portal',
      organizationId: acmeOrg.id,
      assigneeId: adminUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-20)
    },
    {
      id: 'tkt-acme-03',
      title: 'SOC 2 quarterly export truncated audit payloads',
      description: 'CSV export dropped JSON metadata columns beyond row 10,000 for compliance review.',
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.BREACHED,
      dueAt: hoursFromNow(-3),
      resolvedAt: null,
      projectId: 'proj-acme-ledger',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: managerUser.id,
      createdAt: hoursFromNow(-28)
    },
    // Acme FinTech — Active OPEN / IN_PROGRESS
    {
      id: 'tkt-acme-04',
      title: 'Implement idempotency header check on refund API',
      description: 'Ensure duplicate refund requests within a 24h window return the original transaction payload.',
      priority: TicketPriority.HIGH,
      status: TicketStatus.IN_PROGRESS,
      dueAt: hoursFromNow(8),
      resolvedAt: null,
      projectId: 'proj-acme-payments',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: adminUser.id,
      createdAt: hoursFromNow(-5)
    },
    {
      id: 'tkt-acme-05',
      title: 'Add webhook signature rotation guide in onboarding',
      description: 'Clients requested dual-secret verification steps inside the API keys setup tab.',
      priority: TicketPriority.LOW,
      status: TicketStatus.OPEN,
      dueAt: hoursFromNow(36),
      resolvedAt: null,
      projectId: 'proj-acme-portal',
      organizationId: acmeOrg.id,
      assigneeId: null,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-4)
    },
    {
      id: 'tkt-acme-06',
      title: 'Rate limit burst alerts firing for treasury sandbox',
      description: 'Automated nightly load tests hit the 300 req/min sandbox ceiling and triggered PagerDuty noise.',
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.IN_PROGRESS,
      dueAt: hoursFromNow(14),
      resolvedAt: null,
      projectId: 'proj-acme-payments',
      organizationId: acmeOrg.id,
      assigneeId: adminUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-10)
    },
    {
      id: 'tkt-acme-07',
      title: 'Latency spike on 3DS2 challenge verification endpoint',
      description: 'p95 latency rose from 220ms to 1.4s on issuer handoff calls in us-east-1.',
      priority: TicketPriority.CRITICAL,
      status: TicketStatus.IN_PROGRESS,
      dueAt: hoursFromNow(4),
      resolvedAt: null,
      projectId: 'proj-acme-payments',
      organizationId: acmeOrg.id,
      assigneeId: adminUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-2)
    },
    {
      id: 'tkt-acme-08',
      title: 'Document KYB beneficial owner upload size limits',
      description: 'Clarify 10MB PDF limit and accepted extensions directly on the onboarding form.',
      priority: TicketPriority.LOW,
      status: TicketStatus.OPEN,
      dueAt: hoursFromNow(42),
      resolvedAt: null,
      projectId: 'proj-acme-portal',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: managerUser.id,
      createdAt: hoursFromNow(-3)
    },
    {
      id: 'tkt-acme-09',
      title: 'Reconcile ledger timezone offset for APAC merchants',
      description: 'Daily close summary should align to UTC+8 for Singapore enterprise accounts.',
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.OPEN,
      dueAt: hoursFromNow(18),
      resolvedAt: null,
      projectId: 'proj-acme-ledger',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-6)
    },
    // Acme FinTech — RESOLVED tickets (for realistic avg resolution & compliance metrics)
    {
      id: 'tkt-acme-10',
      title: 'Rotate expired TLS certificate on staging API gateway',
      description: 'Renewed wildcard certificate and enabled automated renewal alerts 30 days before expiry.',
      priority: TicketPriority.CRITICAL,
      status: TicketStatus.RESOLVED,
      dueAt: hoursFromNow(-18),
      resolvedAt: hoursFromNow(-21),
      projectId: 'proj-acme-payments',
      organizationId: acmeOrg.id,
      assigneeId: adminUser.id,
      createdById: adminUser.id,
      createdAt: hoursFromNow(-24)
    },
    {
      id: 'tkt-acme-11',
      title: 'Enable SCIM provisioning for Acme Enterprise roles',
      description: 'Mapped Okta security groups directly to ADMIN, MANAGER, and CLIENT roles.',
      priority: TicketPriority.HIGH,
      status: TicketStatus.RESOLVED,
      dueAt: hoursFromNow(-12),
      resolvedAt: hoursFromNow(-17),
      projectId: 'proj-acme-portal',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-26)
    },
    {
      id: 'tkt-acme-12',
      title: 'Fix rounding discrepancy in multi-currency fee report',
      description: 'Applied banker rounding consistently across EUR and GBP line-item totals.',
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.RESOLVED,
      dueAt: hoursFromNow(-8),
      resolvedAt: hoursFromNow(-14),
      projectId: 'proj-acme-ledger',
      organizationId: acmeOrg.id,
      assigneeId: managerUser.id,
      createdById: clientUser.id,
      createdAt: hoursFromNow(-24)
    },
    {
      id: 'tkt-acme-13',
      title: 'Update SLA escalation email footer branding',
      description: 'Refreshed support hours and emergency hotline details in notification templates.',
      priority: TicketPriority.LOW,
      status: TicketStatus.RESOLVED,
      dueAt: hoursFromNow(10),
      resolvedAt: hoursFromNow(-4),
      projectId: 'proj-acme-portal',
      organizationId: acmeOrg.id,
      assigneeId: adminUser.id,
      createdById: adminUser.id,
      createdAt: hoursFromNow(-11)
    },
    // Nova EdTech — 3 isolated tenant tickets
    {
      id: 'tkt-nova-01',
      title: 'Live classroom recording delay in EU-West region',
      description: 'Post-lecture MP4 transcoding exceeded the 2-hour SLA window for 3 courses.',
      priority: TicketPriority.HIGH,
      status: TicketStatus.OPEN,
      dueAt: hoursFromNow(6),
      resolvedAt: null,
      projectId: 'proj-nova-lms',
      organizationId: novaOrg.id,
      assigneeId: novaAdmin.id,
      createdById: novaAdmin.id,
      createdAt: hoursFromNow(-2)
    },
    {
      id: 'tkt-nova-02',
      title: 'SIS roster sync skipped transfer student emails',
      description: 'Nightly CSV import rejected records with uppercase domain names.',
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.IN_PROGRESS,
      dueAt: hoursFromNow(12),
      resolvedAt: null,
      projectId: 'proj-nova-lms',
      organizationId: novaOrg.id,
      assigneeId: novaAdmin.id,
      createdById: novaAdmin.id,
      createdAt: hoursFromNow(-4)
    },
    {
      id: 'tkt-nova-03',
      title: 'Bulk grade export timeout for classes over 400 students',
      description: 'Converted synchronous export to streamed CSV generation to eliminate gateway timeouts.',
      priority: TicketPriority.LOW,
      status: TicketStatus.RESOLVED,
      dueAt: hoursFromNow(-2),
      resolvedAt: hoursFromNow(-6),
      projectId: 'proj-nova-lms',
      organizationId: novaOrg.id,
      assigneeId: novaAdmin.id,
      createdById: novaAdmin.id,
      createdAt: hoursFromNow(-15)
    }
  ];

  for (const ticket of ticketDefs) {
    await prisma.ticket.upsert({
      where: { id: ticket.id },
      update: {
        title: ticket.title,
        description: ticket.description,
        priority: ticket.priority,
        status: ticket.status,
        dueAt: ticket.dueAt,
        resolvedAt: ticket.resolvedAt,
        projectId: ticket.projectId,
        organizationId: ticket.organizationId,
        assigneeId: ticket.assigneeId,
        createdById: ticket.createdById
      },
      create: ticket
    });
  }

  // 5. Seed initial AuditLog entries idempotently
  const auditDefs = [
    {
      id: 'aud-acme-01',
      action: 'PROJECT_CREATED',
      entityType: 'Project',
      entityId: 'proj-acme-payments',
      actorId: adminUser.id,
      organizationId: acmeOrg.id,
      metadata: { name: 'Core Payments Gateway', status: 'ACTIVE' },
      createdAt: hoursFromNow(-48)
    },
    {
      id: 'aud-acme-02',
      action: 'TICKET_CREATED',
      entityType: 'Ticket',
      entityId: 'tkt-acme-01',
      actorId: clientUser.id,
      organizationId: acmeOrg.id,
      metadata: {
        title: 'ACH settlement webhook retrying with 502 timeouts',
        priority: 'CRITICAL'
      },
      createdAt: hoursFromNow(-18)
    },
    {
      id: 'aud-acme-03',
      action: 'TICKET_STATUS_UPDATED',
      entityType: 'Ticket',
      entityId: 'tkt-acme-10',
      actorId: adminUser.id,
      organizationId: acmeOrg.id,
      metadata: {
        title: 'Rotate expired TLS certificate on staging API gateway',
        fromStatus: 'IN_PROGRESS',
        toStatus: 'RESOLVED'
      },
      createdAt: hoursFromNow(-21)
    },
    {
      id: 'aud-acme-04',
      action: 'TICKET_STATUS_UPDATED',
      entityType: 'Ticket',
      entityId: 'tkt-acme-11',
      actorId: managerUser.id,
      organizationId: acmeOrg.id,
      metadata: {
        title: 'Enable SCIM provisioning for Acme Enterprise roles',
        fromStatus: 'OPEN',
        toStatus: 'RESOLVED'
      },
      createdAt: hoursFromNow(-17)
    },
    {
      id: 'aud-acme-05',
      action: 'TICKET_CREATED',
      entityType: 'Ticket',
      entityId: 'tkt-acme-07',
      actorId: clientUser.id,
      organizationId: acmeOrg.id,
      metadata: {
        title: 'Latency spike on 3DS2 challenge verification endpoint',
        priority: 'CRITICAL'
      },
      createdAt: hoursFromNow(-2)
    },
    {
      id: 'aud-nova-01',
      action: 'PROJECT_CREATED',
      entityType: 'Project',
      entityId: 'proj-nova-lms',
      actorId: novaAdmin.id,
      organizationId: novaOrg.id,
      metadata: { name: 'Campus LMS Platform', status: 'ACTIVE' },
      createdAt: hoursFromNow(-36)
    }
  ];

  for (const log of auditDefs) {
    await prisma.auditLog.upsert({
      where: { id: log.id },
      update: {},
      create: log
    });
  }

  console.log('Seed complete:');
  console.log('  - Organizations: 2 (Acme FinTech, Nova EdTech)');
  console.log('  - Users: 4 (admin/manager/client@clientpulse.io + nova@clientpulse.io)');
  console.log('  - Projects: 4');
  console.log('  - Tickets: 16 (3 overdue/breached in Acme FinTech)');
  console.log('  - Demo Password: Password123!');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
