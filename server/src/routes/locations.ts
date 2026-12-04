import { Router } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Location } from '../models/Location.js';
import type { IUser } from '../models/User.js';
import { toDirectoryStudentDto } from '../utils/dto.js';
import { AppError } from '../middleware/error.js';

const router = Router();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (_req, res, next) => {
  try {
    const [locations, counts] = await Promise.all([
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
      locations: locations.map((loc) => ({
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

router.get('/:slug/students', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    const slug = String(req.params.slug).toLowerCase();
    const loc = await Location.findOne({ slug, isActive: true }).lean();
    if (!loc) {
      throw new AppError(404, 'Joining location not found.');
    }

    const requester = req.authUser!;
    const isAdmin = requester.role === 'admin';

    // Backend-enforced Directory Lock (Admin superuser bypasses lock)
    if (!isAdmin) {
      const ownJoining = await JoiningInformation.findOne({
        userId: requester._id,
        isShared: true,
      }).lean();

      if (!ownJoining) {
        res.status(403).json({
          code: 'JOINING_INFO_REQUIRED',
          error:
            "You haven't shared your joining information yet. Share your joining information first to unlock directories.",
        });
        return;
      }
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const college = typeof req.query.college === 'string' ? req.query.college.trim() : '';
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';
    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'doj_asc';
    const batch =
      typeof req.query.batch === 'string' && req.query.batch.trim()
        ? req.query.batch.trim()
        : requester.joiningBatch || '2027';

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));

    const joiningFilter: Record<string, unknown> = {
      location: slug,
      isShared: true,
    };
    if (batch !== 'all') {
      joiningFilter.joiningBatch = batch;
    }

    if (dateFrom || dateTo) {
      const dateQuery: Record<string, Date> = {};
      if (dateFrom && !Number.isNaN(Date.parse(dateFrom))) {
        dateQuery.$gte = new Date(dateFrom);
      }
      if (dateTo && !Number.isNaN(Date.parse(dateTo))) {
        dateQuery.$lte = new Date(dateTo);
      }
      if (Object.keys(dateQuery).length > 0) {
        joiningFilter.joiningDate = dateQuery;
      }
    }

    const sortOrder: Record<string, 1 | -1> =
      sortParam === 'doj_desc'
        ? { joiningDate: -1 }
        : sortParam === 'newest'
          ? { sharedAt: -1 }
          : { joiningDate: 1 };

    const records = await JoiningInformation.find(joiningFilter)
      .sort(sortOrder)
      .populate<{ userId: IUser | null }>('userId');

    const blockedSet = new Set((requester.blockedUsers || []).map((id) => id.toString()));
    const searchRegex = search ? new RegExp(escapeRegex(search), 'i') : null;
    const collegeRegex = college ? new RegExp(escapeRegex(college), 'i') : null;

    const filtered = records.filter((rec) => {
      const student = rec.userId;
      if (!student) return false;
      if (student.isSuspended) return false;
      if (!isAdmin && student.isProfileHidden) return false;
      if (blockedSet.has(student._id.toString())) return false;
      if (searchRegex && !searchRegex.test(student.fullName)) return false;
      if (collegeRegex && !collegeRegex.test(student.collegeName)) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);

    const colleges = Array.from(
      new Set(
        records
          .map((r) => r.userId)
          .filter((u): u is IUser => Boolean(u && !u.isSuspended && (isAdmin || !u.isProfileHidden)))
          .map((u) => u.collegeName)
      )
    ).sort();

    res.json({
      location: {
        slug: loc.slug,
        name: loc.name,
        city: loc.city,
        officeCode: loc.officeCode,
        description: loc.description,
      },
      students: paginated.map((rec) =>
        toDirectoryStudentDto(rec.userId!, rec as unknown as import('../models/JoiningInformation.js').IJoiningInformation)
      ),
      colleges,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
