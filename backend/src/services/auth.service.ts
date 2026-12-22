import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { signAuthToken } from '../middleware/auth';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

const SALT_ROUNDS = 10;

function slugifyOrgName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'org'}-${suffix}`;
}

function serializeUser(user: {
  id: string;
  email: string;
  name: string;
  role: Role;
  organizationId: string;
  createdAt: Date;
  organization: {
    id: string;
    name: string;
    slug: string;
    slaTargetHours: number;
  };
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    createdAt: user.createdAt,
    organization: user.organization
  };
}

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const orgName = input.organizationName || `${input.name}'s Workspace`;

  // Never trust a client-supplied organizationId: new signups get an isolated tenant.
  const user = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: orgName,
        slug: slugifyOrgName(orgName),
        slaTargetHours: 24
      }
    });

    const createdUser = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        role: Role.ADMIN,
        organizationId: organization.id
      },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, slaTargetHours: true }
        }
      }
    });

    await tx.auditLog.create({
      data: {
        action: 'ORGANIZATION_REGISTERED',
        entityType: 'Organization',
        entityId: organization.id,
        actorId: createdUser.id,
        organizationId: organization.id,
        metadata: { organizationName: organization.name, adminEmail: createdUser.email }
      }
    });

    return createdUser;
  });

  const token = signAuthToken({
    userId: user.id,
    role: user.role,
    organizationId: user.organizationId
  });

  return { token, user: serializeUser(user) };
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      organization: {
        select: { id: true, name: true, slug: true, slaTargetHours: true }
      }
    }
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signAuthToken({
    userId: user.id,
    role: user.role,
    organizationId: user.organizationId
  });

  return { token, user: serializeUser(user) };
}

export async function getCurrentUser(userId: string, organizationId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, organizationId },
    include: {
      organization: {
        select: { id: true, name: true, slug: true, slaTargetHours: true }
      }
    }
  });

  if (!user) {
    throw new AppError(401, 'User session is no longer valid');
  }

  return serializeUser(user);
}

export async function listOrganizationUsers(organizationId: string) {
  return prisma.user.findMany({
    where: { organizationId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    },
    orderBy: [{ role: 'asc' }, { name: 'asc' }]
  });
}
