import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env when running locally or from workspace subfolder
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export function getEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const jwtSecret =
    process.env.JWT_SECRET ||
    (nodeEnv === 'test'
      ? 'test-only-jwt-secret-that-is-sufficiently-long-123456'
      : 'dev-only-jwt-secret-change-me-in-production-123456');

  return {
    nodeEnv,
    isProd: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    port: Number(process.env.PORT || 5000),
    mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/epam_connect',
    jwtSecret,
    appUrl: (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, ''),
    adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    adminPassword: process.env.ADMIN_PASSWORD || '',
    adminFullName: (process.env.ADMIN_FULL_NAME || 'EPAM Connect Admin').trim(),
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    emailFrom: process.env.EMAIL_FROM || 'EPAM Connect <noreply@epamconnect.local>',
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
  };
}
