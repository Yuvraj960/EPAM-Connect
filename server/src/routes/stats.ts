import { Router } from 'express';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Location } from '../models/Location.js';
import { Announcement } from '../models/Announcement.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

// Public aggregate stats (zero PII exposed)
router.get('/public', async (_req, res, next) => {
  try {
    const [registeredStudents, sharedProfiles, activeLocations, locationDocs, counts] =
      await Promise.all([
        User.countDocuments({ role: 'student', isSuspended: false }),
        JoiningInformation.countDocuments({ isShared: true }),
        Location.countDocuments({ isActive: true }),
        Location.find({ isActive: true }).sort({ order: 1 }).lean(),
        JoiningInformation.aggregate([
          { $match: { isShared: true } },
          {
            $lookup: {
              from: 'users',
              localField: 'userId',
              foreignField: '_id',
              as: 'user',
            },
          },
          { $unwind: '$user' },
          {
            $match: {
              'user.isProfileHidden': false,
              'user.isSuspended': false,
            },
          },
          { $group: { _id: '$location', count: { $sum: 1 } } },
        ]),
      ]);

    const countMap = new Map<string, number>(
      counts.map((c: { _id: string; count: number }) => [c._id, c.count])
    );

    res.json({
      stats: {
        registeredStudents,
        sharedProfiles,
        activeLocations,
      },
      locations: locationDocs.map((loc) => ({
        slug: loc.slug,
        name: loc.name,
        city: loc.city,
        officeCode: loc.officeCode,
        description: loc.description,
        addressHint: loc.addressHint,
        sharedCount: countMap.get(loc.slug) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/announcements', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const batch = req.authUser!.joiningBatch || '2027';
    const announcements = await Announcement.find({
      joiningBatch: batch,
    })
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(10)
      .lean();

    res.json({
      announcements: announcements.map((a) => ({
        id: String(a._id),
        title: a.title,
        body: a.body,
        location: a.location,
        joiningBatch: a.joiningBatch,
        isPinned: a.isPinned,
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
