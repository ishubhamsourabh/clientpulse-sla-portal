import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AUTH_COOKIE_NAME, env } from '../config/env';
import { AuthUser } from '../types/express';
import { AppError } from './errorHandler';

const COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function signAuthToken(payload: AuthUser): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn']
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.cookieSecure,
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.cookieSecure,
    path: '/'
  });
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;

  if (!token) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as Partial<AuthUser>;
    if (!decoded.userId || !decoded.role || !decoded.organizationId) {
      next(new AppError(401, 'Invalid authentication token'));
      return;
    }

    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      organizationId: decoded.organizationId
    };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired authentication token'));
  }
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, `Forbidden: requires role ${allowedRoles.join(' or ')}`));
      return;
    }
    next();
  };
}
