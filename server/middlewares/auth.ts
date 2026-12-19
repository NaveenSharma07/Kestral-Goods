import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { db } from '../db/store.ts';
import type { UserRole } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';

export interface AuthPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError('Authentication required', 401));
  }
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthPayload;
    const user = db.read().users.find((u) => u.id === decoded.sub);
    if (!user || !user.isActive) {
      return next(new AppError('Account is inactive or no longer exists', 401));
    }
    req.user = {
      sub: user.id,
      role: user.role,
      email: user.email,
    };
    next();
  } catch {
    next(new AppError('Invalid or expired access token', 401));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };
}

/**
 * Verifies same-origin or custom request header on cookie-authenticated POST routes
 * as CSRF protection alongside HttpOnly + SameSite=None; Partitioned cookies.
 */
export function verifyCookieOrigin(req: Request, _res: Response, next: NextFunction): void {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'KestrelClient') {
    return next();
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host.split(',')[0].trim()) {
        return next();
      }
    } catch {
      return next(new AppError('Invalid request origin', 403));
    }
  }
  next(new AppError('CSRF validation failed', 403));
}
