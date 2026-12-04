import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { getEnv } from '../config/env.js';

export class AppError extends Error {
  statusCode: number;
  code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message || 'Validation failed.',
      issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({ error: 'A record with that unique value already exists.' });
    return;
  }

  const env = getEnv();
  if (!env.isTest) {
    console.error('[Server Error]', err);
  }

  res.status(500).json({
    error: env.isProd ? 'Internal server error.' : err instanceof Error ? err.message : 'Internal server error.',
  });
}
