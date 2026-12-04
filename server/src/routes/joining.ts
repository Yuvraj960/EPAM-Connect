import { Router } from 'express';
import { shareJoiningSchema } from '@epam-connect/shared';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Location } from '../models/Location.js';
import { Notification } from '../models/Notification.js';
import { toJoiningDto, toOwnUserDto } from '../utils/dto.js';
import { AppError } from '../middleware/error.js';

const router = Router();
router.use(authenticate);

router.get('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const joining = await JoiningInformation.findOne({ userId: req.authUser!._id });
    res.json({ joining: toJoiningDto(joining) });
  } catch (err) {
    next(err);
  }
});

async function handleUpsertJoining(req: AuthenticatedRequest) {
  const parsed = shareJoiningSchema.parse(req.body);
  const user = req.authUser!;

  const loc = await Location.findOne({ slug: parsed.location, isActive: true });
  if (!loc) {
    throw new AppError(400, 'Selected joining location is invalid or inactive.');
  }

  // Allow inline LinkedIn URL addition/editing right from the Share Joining form
  if (typeof req.body?.linkedinUrl === 'string') {
    user.linkedinUrl = parsed.linkedinUrl;
    await user.save();
  }

  const effectiveLinkedin = user.linkedinUrl?.trim() || '';
  const hasReachableContact =
    (parsed.contactVisibility.linkedin && Boolean(effectiveLinkedin)) ||
    parsed.contactVisibility.email ||
    parsed.contactVisibility.phone;

  if (!hasReachableContact) {
    throw new AppError(
      400,
      'Please provide your LinkedIn profile URL or select Email / Phone to share.'
    );
  }

  const existing = await JoiningInformation.findOne({ userId: user._id });
  const now = new Date();

  const wasSharedBefore = Boolean(existing?.isShared && existing?.location === parsed.location);
  const updated = await JoiningInformation.findOneAndUpdate(
    { userId: user._id },
    {
      userId: user._id,
      joiningBatch: parsed.joiningBatch || user.joiningBatch || '2027',
      joiningDate: new Date(parsed.joiningDate),
      location: parsed.location,
      contactVisibility: parsed.contactVisibility,
      isShared: true,
      consentAcceptedAt: now,
      sharedAt: existing?.sharedAt || now,
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (!wasSharedBefore) {
    const peers = await JoiningInformation.find({
      location: parsed.location,
      joiningBatch: updated.joiningBatch,
      isShared: true,
      userId: { $ne: user._id },
    })
      .select('userId')
      .limit(50)
      .lean();

    if (peers.length > 0) {
      await Notification.insertMany(
        peers.map((p) => ({
          userId: p.userId,
          type: 'new_joiner',
          title: `New student joining ${loc.name}`,
          message: `${user.fullName} (${user.collegeName}) shared their joining info for ${loc.name}.`,
          link: `/locations/${loc.slug}`,
        }))
      );
    }
  }

  return { joining: toJoiningDto(updated), user: toOwnUserDto(user) };
}

router.post('/share', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await handleUpsertJoining(req);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.put('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await handleUpsertJoining(req);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await JoiningInformation.findOne({ userId: req.authUser!._id });
    if (existing) {
      existing.isShared = false;
      await existing.save();
    }
    res.json({
      message: 'Your joining information has been withdrawn from all directories.',
      joining: toJoiningDto(existing),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
