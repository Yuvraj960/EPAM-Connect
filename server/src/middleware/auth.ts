import type { NextFunction, Request, Response } from 'express';
import { User, type IUser } from '../models/User.js';
import { AUTH_COOKIE_NAME, verifyAuthJwt } from '../utils/auth.js';
import type { UserRole } from '@epam-connect/shared';

export interface AuthenticatedRequest extends Request {
  authUser?: IUser;
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const payload = verifyAuthJwt(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Session expired or user no longer exists.' });
      return;
    }

    if (user.isSuspended) {
      res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        error: 'Your account has been suspended by an administrator.',
      });
      return;
    }

    req.authUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }
    const payload = verifyAuthJwt(token);
    const user = await User.findById(payload.sub);
    if (user && !user.isSuspended) {
      req.authUser = user;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}
