import { Role } from '@prisma/client';

export interface AuthUser {
  userId: string;
  role: Role;
  organizationId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
