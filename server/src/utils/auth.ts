import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { getEnv } from '../config/env.js';
import type { UserRole } from '@epam-connect/shared';

export const AUTH_COOKIE_NAME = 'epam_connect_token';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateOpaqueToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signAuthJwt(payload: AuthTokenPayload): string {
  const env = getEnv();
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '7d' });
}

export function verifyAuthJwt(token: string): AuthTokenPayload {
  const env = getEnv();
  return jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
}

export function setAuthCookie(res: Response, token: string): void {
  const env = getEnv();
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  const env = getEnv();
  res.cookie(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
}
