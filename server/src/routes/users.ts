import { Router } from 'express';
import { z } from 'zod';
import { changePasswordSchema, updateProfileSchema } from '@epam-connect/shared';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { clearAuthCookie, hashPassword, verifyPassword } from '../utils/auth.js';
import { toJoiningDto, toOwnUserDto } from '../utils/dto.js';
import { AppError } from '../middleware/error.js';

const router = Router();

router.use(authenticate);

router.get('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;
    const joining = await JoiningInformation.findOne({ userId: user._id });
    res.json({
      user: toOwnUserDto(user),
      joining: toJoiningDto(joining),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const user = req.authUser!;

    user.fullName = parsed.fullName;
    user.phoneNumber = parsed.phoneNumber;
    user.linkedinUrl = parsed.linkedinUrl;
    user.collegeName = parsed.collegeName;
    user.avatarUrl = parsed.avatarUrl;
    user.hasReceivedOfferLetter = parsed.hasReceivedOfferLetter;
    user.offerRole = parsed.hasReceivedOfferLetter ? parsed.offerRole : '';
    await user.save();

    res.json({ user: toOwnUserDto(user) });
  } catch (err) {
    next(err);
  }
});

router.put('/me/password', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const user = await User.findById(req.authUser!._id).select('+passwordHash');
    if (!user) {
      throw new AppError(404, 'User not found.');
    }

    const valid = await verifyPassword(parsed.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(400, 'Current password is incorrect.');
    }

    user.passwordHash = await hashPassword(parsed.newPassword);
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/me/visibility', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { isProfileHidden } = z.object({ isProfileHidden: z.boolean() }).parse(req.body);
    const user = req.authUser!;
    user.isProfileHidden = isProfileHidden;
    await user.save();

    res.json({ user: toOwnUserDto(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/me/block/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.authUser!._id.toString()) {
      throw new AppError(400, 'You cannot block yourself.');
    }
    const targetExists = await User.exists({ _id: targetId });
    if (!targetExists) {
      throw new AppError(404, 'User not found.');
    }

    await User.updateOne(
      { _id: req.authUser!._id },
      { $addToSet: { blockedUsers: targetId } }
    );
    const updated = await User.findById(req.authUser!._id);
    res.json({ user: toOwnUserDto(updated!) });
  } catch (err) {
    next(err);
  }
});

router.delete('/me/block/:userId', async (req: AuthenticatedRequest, res, next) => {
  try {
    await User.updateOne(
      { _id: req.authUser!._id },
      { $pull: { blockedUsers: req.params.userId } }
    );
    const updated = await User.findById(req.authUser!._id);
    res.json({ user: toOwnUserDto(updated!) });
  } catch (err) {
    next(err);
  }
});

router.delete('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.authUser!._id;
    await JoiningInformation.deleteOne({ userId });
    await User.deleteOne({ _id: userId });
    clearAuthCookie(res);
    res.json({ message: 'Your account and joining information have been permanently deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
