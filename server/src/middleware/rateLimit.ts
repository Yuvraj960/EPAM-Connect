import rateLimit from 'express-rate-limit';
import { getEnv } from '../config/env.js';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => getEnv().isTest,
  message: {
    error: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => getEnv().isTest,
  message: {
    error: 'Too many requests. Please slow down and try again shortly.',
  },
});
