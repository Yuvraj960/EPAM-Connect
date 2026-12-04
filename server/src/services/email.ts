import nodemailer from 'nodemailer';
import { getEnv } from '../config/env.js';

export interface EmailDispatchResult {
  delivered: boolean;
  previewUrl?: string;
}

// Stores latest dev/test email links in memory so automated tests & local dev work without external SMTP
const devEmailOutbox = new Map<string, { verificationLink?: string; resetLink?: string }>();

export function getDevEmailLinks(email: string) {
  return devEmailOutbox.get(email.toLowerCase());
}

export function clearDevEmailOutbox() {
  devEmailOutbox.clear();
}

async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const env = getEnv();
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    if (!env.isTest) {
      console.info(`[Email Dev Preview] To: ${to} | Subject: ${subject}\n${text}`);
    }
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });

  return true;
}

export async function sendVerificationEmail(
  to: string,
  fullName: string,
  rawToken: string
): Promise<EmailDispatchResult> {
  const env = getEnv();
  const link = `${env.appUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const key = to.toLowerCase();
  devEmailOutbox.set(key, { ...devEmailOutbox.get(key), verificationLink: link });

  const delivered = await sendEmail(
    to,
    'Verify your EPAM Connect email',
    `<p>Hi ${fullName},</p><p>Welcome to EPAM Connect! Please verify your email address by clicking below:</p><p><a href="${link}">Verify Email</a></p><p>This link expires in 24 hours.</p>`,
    `Hi ${fullName},\n\nVerify your EPAM Connect email: ${link}\n\nThis link expires in 24 hours.`
  );

  return {
    delivered,
    previewUrl: delivered || env.isProd ? undefined : link,
  };
}

export async function sendPasswordResetEmail(
  to: string,
  fullName: string,
  rawToken: string
): Promise<EmailDispatchResult> {
  const env = getEnv();
  const link = `${env.appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const key = to.toLowerCase();
  devEmailOutbox.set(key, { ...devEmailOutbox.get(key), resetLink: link });

  const delivered = await sendEmail(
    to,
    'Reset your EPAM Connect password',
    `<p>Hi ${fullName},</p><p>We received a request to reset your EPAM Connect password. Click below to set a new password:</p><p><a href="${link}">Reset Password</a></p><p>This link expires in 1 hour. If you did not request this, you can safely ignore this email.</p>`,
    `Hi ${fullName},\n\nReset your EPAM Connect password: ${link}\n\nThis link expires in 1 hour.`
  );

  return {
    delivered,
    previewUrl: delivered || env.isProd ? undefined : link,
  };
}
