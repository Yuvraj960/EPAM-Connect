import { Router } from 'express';
import { z } from 'zod';
import { createAnnouncementSchema, createLocationSchema } from '@epam-connect/shared';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Report } from '../models/Report.js';
import { Location } from '../models/Location.js';
import { Announcement } from '../models/Announcement.js';
import { Post } from '../models/Post.js';
import { Notification } from '../models/Notification.js';
import { toAdminStudentDto } from '../utils/dto.js';
import { AppError } from '../middleware/error.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

// Superuser view: sees EVERY student across all locations + unshared students
router.get('/students', async (req, res, next) => {
  try {
    const location = typeof req.query.location === 'string' ? req.query.location.trim() : 'all';
    const batch = typeof req.query.batch === 'string' ? req.query.batch.trim() : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';

    const userFilter: Record<string, unknown> = {};
    if (batch && batch !== 'all') userFilter.joiningBatch = batch;
    if (status === 'suspended') userFilter.isSuspended = true;
    if (status === 'verified') userFilter.emailVerified = true;
    if (status === 'unverified') userFilter.emailVerified = false;

    const [users, joinings] = await Promise.all([
      User.find(userFilter).sort({ createdAt: -1 }),
      JoiningInformation.find({}),
    ]);

    const joiningMap = new Map(joinings.map((j) => [j.userId.toString(), j]));

    const combined = users
      .map((u) => {
        const j = joiningMap.get(u._id.toString()) || null;
        return { user: u, joining: j };
      })
      .filter(({ user, joining }) => {
        if (location === 'unshared') {
          if (joining && joining.isShared) return false;
        } else if (location !== 'all') {
          if (!joining || !joining.isShared || joining.location !== location) return false;
        }

        if (search) {
          const hay = `${user.fullName} ${user.email} ${user.collegeName} ${user.phoneNumber}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    res.json({
      total: combined.length,
      students: combined.map(({ user, joining }) => toAdminStudentDto(user, joining)),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/suspend', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { isSuspended } = z.object({ isSuspended: z.boolean() }).parse(req.body);
    if (req.params.id === req.authUser!._id.toString()) {
      throw new AppError(400, 'You cannot suspend your own admin account.');
    }

    const target = await User.findById(req.params.id);
    if (!target) throw new AppError(404, 'User not found.');
    if (target.role === 'admin') throw new AppError(400, 'Cannot suspend an admin account.');

    target.isSuspended = isSuspended;
    await target.save();

    res.json({ message: isSuspended ? 'User suspended.' : 'User unsuspended.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.params.id === req.authUser!._id.toString()) {
      throw new AppError(400, 'You cannot delete your own admin account.');
    }
    const target = await User.findById(req.params.id);
    if (!target) throw new AppError(404, 'User not found.');
    if (target.role === 'admin') throw new AppError(400, 'Cannot delete an admin account.');

    await JoiningInformation.deleteOne({ userId: target._id });
    await User.deleteOne({ _id: target._id });
    res.json({ message: 'User deleted permanently.' });
  } catch (err) {
    next(err);
  }
});

router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await Report.find({})
      .sort({ createdAt: -1 })
      .populate<{ reportedBy: { fullName: string; email: string } | null }>('reportedBy', 'fullName email');

    res.json({
      reports: reports.map((r) => ({
        id: r._id.toString(),
        targetType: r.targetType,
        targetId: r.targetId.toString(),
        reason: r.reason,
        details: r.details,
        status: r.status,
        adminNote: r.adminNote || '',
        reportedBy: r.reportedBy
          ? { fullName: r.reportedBy.fullName, email: r.reportedBy.email }
          : null,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['pending', 'reviewed', 'resolved', 'dismissed']),
        adminNote: z.string().max(500).optional(),
        hideTargetPost: z.boolean().optional(),
      })
      .parse(req.body);

    const report = await Report.findById(req.params.id);
    if (!report) throw new AppError(404, 'Report not found.');

    report.status = body.status;
    if (body.adminNote !== undefined) report.adminNote = body.adminNote;
    report.reviewedBy = req.authUser!._id;
    await report.save();

    if (body.hideTargetPost && report.targetType === 'post') {
      await Post.updateOne({ _id: report.targetId }, { isHidden: true });
    }

    res.json({ message: 'Report updated.' });
  } catch (err) {
    next(err);
  }
});

router.get('/locations', async (_req, res, next) => {
  try {
    const locations = await Location.find({}).sort({ order: 1 }).lean();
    res.json({ locations });
  } catch (err) {
    next(err);
  }
});

router.post('/locations', async (req, res, next) => {
  try {
    const parsed = createLocationSchema.parse(req.body);
    const created = await Location.create({ ...parsed, isActive: true });
    res.status(201).json({ location: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/locations/:slug', async (req, res, next) => {
  try {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    const updated = await Location.findOneAndUpdate(
      { slug: req.params.slug },
      { isActive },
      { new: true }
    );
    if (!updated) throw new AppError(404, 'Location not found.');
    res.json({ location: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/announcements', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createAnnouncementSchema.parse(req.body);
    const announcement = await Announcement.create({
      ...parsed,
      createdBy: req.authUser!._id,
    });

    const targetStudents = await User.find({
      role: 'student',
      isSuspended: false,
      joiningBatch: parsed.joiningBatch,
    })
      .select('_id')
      .limit(200);

    if (targetStudents.length > 0) {
      await Notification.insertMany(
        targetStudents.map((s) => ({
          userId: s._id,
          type: 'announcement',
          title: parsed.title,
          message: parsed.body.slice(0, 200),
          link: '/dashboard',
        }))
      );
    }

    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
});

router.delete('/announcements/:id', async (req, res, next) => {
  try {
    await Announcement.deleteOne({ _id: req.params.id });
    res.json({ message: 'Announcement removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
