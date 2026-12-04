import { Router } from 'express';
import { roommateProfileSchema } from '@epam-connect/shared';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { RoommateProfile } from '../models/RoommateProfile.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Location } from '../models/Location.js';
import type { IUser } from '../models/User.js';
import { AppError } from '../middleware/error.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    const requester = req.authUser!;
    const isAdmin = requester.role === 'admin';

    if (!isAdmin) {
      const ownJoining = await JoiningInformation.findOne({
        userId: requester._id,
        isShared: true,
      }).lean();
      if (!ownJoining) {
        res.status(403).json({
          code: 'JOINING_INFO_REQUIRED',
          error: 'Share your joining information first to browse roommate listings.',
        });
        return;
      }
    }

    const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const roomType = typeof req.query.roomType === 'string' ? req.query.roomType.trim() : '';
    const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : 0;
    const batch =
      typeof req.query.batch === 'string' && req.query.batch.trim()
        ? req.query.batch.trim()
        : requester.joiningBatch || '2027';

    const query: Record<string, unknown> = { isActive: true };
    if (batch !== 'all') query.joiningBatch = batch;
    if (location && location !== 'all') query.location = location;
    if (roomType && roomType !== 'all') query.roomType = roomType;
    if (maxBudget > 0 && !Number.isNaN(maxBudget)) {
      query.monthlyBudget = { $lte: maxBudget };
    }

    const listings = await RoommateProfile.find(query)
      .sort({ updatedAt: -1 })
      .populate<{ userId: IUser | null }>('userId');

    const blockedSet = new Set((requester.blockedUsers || []).map((id) => id.toString()));

    const roommates = listings
      .filter((l) => {
        const u = l.userId;
        if (!u || u.isSuspended) return false;
        if (!isAdmin && u.isProfileHidden) return false;
        if (blockedSet.has(u._id.toString())) return false;
        return true;
      })
      .map((l) => {
        const u = l.userId!;
        const contacts: { linkedinUrl?: string; email?: string; phoneNumber?: string } = {};
        if (l.contactVisibility.linkedin && u.linkedinUrl) contacts.linkedinUrl = u.linkedinUrl;
        if (l.contactVisibility.email) contacts.email = u.email;
        if (l.contactVisibility.phone) contacts.phoneNumber = u.phoneNumber;

        return {
          id: l._id.toString(),
          userId: u._id.toString(),
          fullName: u.fullName,
          collegeName: u.collegeName,
          location: l.location,
          joiningBatch: l.joiningBatch,
          preferredLocality: l.preferredLocality,
          monthlyBudget: l.monthlyBudget,
          roomType: l.roomType,
          moveInDate: l.moveInDate,
          foodPreference: l.foodPreference,
          notes: l.notes,
          contacts,
        };
      });

    res.json({ roommates });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const mine = await RoommateProfile.findOne({ userId: req.authUser!._id, isActive: true });
    res.json({ listing: mine });
  } catch (err) {
    next(err);
  }
});

router.put('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = roommateProfileSchema.parse(req.body);
    const user = req.authUser!;

    const loc = await Location.findOne({ slug: parsed.location, isActive: true });
    if (!loc) throw new AppError(400, 'Selected location is invalid.');

    const hasReachableContact =
      (parsed.contactVisibility.linkedin && Boolean(user.linkedinUrl)) ||
      parsed.contactVisibility.email ||
      parsed.contactVisibility.phone;

    if (!hasReachableContact) {
      throw new AppError(
        400,
        'Add a LinkedIn URL to your profile or enable Email / Phone contact visibility.'
      );
    }

    const listing = await RoommateProfile.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        location: parsed.location,
        joiningBatch: user.joiningBatch || '2027',
        preferredLocality: parsed.preferredLocality,
        monthlyBudget: parsed.monthlyBudget,
        roomType: parsed.roomType,
        moveInDate: new Date(parsed.moveInDate),
        foodPreference: parsed.foodPreference,
        notes: parsed.notes,
        contactVisibility: parsed.contactVisibility,
        isActive: true,
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({ listing });
  } catch (err) {
    next(err);
  }
});

router.delete('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    await RoommateProfile.updateOne({ userId: req.authUser!._id }, { isActive: false });
    res.json({ message: 'Roommate listing removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
