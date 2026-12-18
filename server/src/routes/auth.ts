import { Router } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@epam-connect/shared';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import {
  clearAuthCookie,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  setAuthCookie,
  signAuthJwt,
  verifyPassword,
} from '../utils/auth.js';
import { toJoiningDto, toOwnUserDto } from '../utils/dto.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.js';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/error.js';
import { getEnv } from '../config/env.js';

const router = Router();

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      throw new AppError(409, 'An account with this email address already exists.');
    }

    const env = getEnv();
    const passwordHash = await hashPassword(parsed.password);
    const normalizedOfferRole = parsed.hasReceivedOfferLetter ? parsed.offerRole : '';

    if (!env.requireEmailVerification) {
      const user = await User.create({
        fullName: parsed.fullName,
        email: parsed.email,
        phoneNumber: parsed.phoneNumber,
        linkedinUrl: parsed.linkedinUrl,
        collegeName: parsed.collegeName,
        joiningBatch: parsed.joiningBatch,
        hasReceivedOfferLetter: parsed.hasReceivedOfferLetter,
        offerRole: normalizedOfferRole,
        passwordHash,
        role: 'student',
        emailVerified: true,
      });

      const token = signAuthJwt({
        sub: user._id.toString(),
        role: user.role,
        email: user.email,
      });
      setAuthCookie(res, token);

      res.status(201).json({
        message: 'Registration successful.',
        requiresVerification: false,
        user: toOwnUserDto(user),
        joining: null,
      });
      return;
    }

    const { rawToken, tokenHash } = generateOpaqueToken();

    const user = await User.create({
      fullName: parsed.fullName,
      email: parsed.email,
      phoneNumber: parsed.phoneNumber,
      linkedinUrl: parsed.linkedinUrl,
      collegeName: parsed.collegeName,
      joiningBatch: parsed.joiningBatch,
      hasReceivedOfferLetter: parsed.hasReceivedOfferLetter,
      offerRole: normalizedOfferRole,
      passwordHash,
      role: 'student',
      emailVerified: false,
      verificationTokenHash: tokenHash,
      verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const mailResult = await sendVerificationEmail(user.email, user.fullName, rawToken);

    res.status(201).json({
      message: 'Registration successful. Please verify your email address before logging in.',
      requiresVerification: true,
      user: toOwnUserDto(user),
      ...(mailResult.previewUrl ? { devVerificationUrl: mailResult.previewUrl } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/verify-email', async (req, res, next) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!token) {
      throw new AppError(400, 'Verification token is missing.');
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      verificationTokenHash: tokenHash,
      verificationTokenExpires: { $gt: new Date() },
    }).select('+verificationTokenHash +verificationTokenExpires');

    if (!user) {
      throw new AppError(400, 'Verification link is invalid or has expired.');
    }

    user.emailVerified = true;
    user.verificationTokenHash = null;
    user.verificationTokenExpires = null;
    await user.save();

    res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-verification', authRateLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await User.findOne({ email });

    if (!user || user.emailVerified) {
      res.json({
        message: 'If your account is awaiting verification, a new verification link has been sent.',
      });
      return;
    }

    const { rawToken, tokenHash } = generateOpaqueToken();
    user.verificationTokenHash = tokenHash;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const mailResult = await sendVerificationEmail(user.email, user.fullName, rawToken);
    res.json({
      message: 'If your account is awaiting verification, a new verification link has been sent.',
      ...(mailResult.previewUrl ? { devVerificationUrl: mailResult.previewUrl } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await User.findOne({ email: parsed.email }).select('+passwordHash');

    if (!user) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password.');
    }

    if (user.isSuspended) {
      throw new AppError(403, 'Your account has been suspended. Contact an administrator.', 'ACCOUNT_SUSPENDED');
    }

    if (getEnv().requireEmailVerification && !user.emailVerified) {
      throw new AppError(
        403,
        'Please verify your email address before logging in.',
        'EMAIL_NOT_VERIFIED'
      );
    }

    const token = signAuthJwt({
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    });
    setAuthCookie(res, token);

    const joining = await JoiningInformation.findOne({ userId: user._id });

    res.json({
      user: toOwnUserDto(user),
      joining: toJoiningDto(joining),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

router.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await User.findOne({ email });

    let previewUrl: string | undefined;
    if (user && !user.isSuspended) {
      const { rawToken, tokenHash } = generateOpaqueToken();
      user.resetTokenHash = tokenHash;
      user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const mailResult = await sendPasswordResetEmail(user.email, user.fullName, rawToken);
      previewUrl = mailResult.previewUrl;
    }

    res.json({
      message: 'If an account with that email exists, a password reset link has been sent.',
      ...(previewUrl ? { devResetUrl: previewUrl } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.parse(req.body);
    const tokenHash = hashToken(parsed.token);

    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    }).select('+resetTokenHash +resetTokenExpires +passwordHash');

    if (!user) {
      throw new AppError(400, 'Password reset link is invalid or has expired.');
    }

    user.passwordHash = await hashPassword(parsed.password);
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser;
    if (!user) {
      res.json({
        authenticated: false,
        user: null,
        joining: null,
      });
      return;
    }

    const joining = await JoiningInformation.findOne({ userId: user._id });
    res.json({
      authenticated: true,
      user: toOwnUserDto(user),
      joining: toJoiningDto(joining),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
