import { Router } from 'express';
import { createReportSchema } from '@epam-connect/shared';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { Report } from '../models/Report.js';
import { AppError } from '../middleware/error.js';

const router = Router();
router.use(authenticate);

router.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createReportSchema.parse(req.body);
    if (parsed.targetType === 'user' && parsed.targetId === req.authUser!._id.toString()) {
      throw new AppError(400, 'You cannot report yourself.');
    }

    const existing = await Report.findOne({
      reportedBy: req.authUser!._id,
      targetType: parsed.targetType,
      targetId: parsed.targetId,
      status: 'pending',
    });

    if (existing) {
      throw new AppError(409, 'You have already submitted a pending report for this item.');
    }

    const report = await Report.create({
      reportedBy: req.authUser!._id,
      targetType: parsed.targetType,
      targetId: parsed.targetId,
      reason: parsed.reason,
      details: parsed.details,
    });

    res.status(201).json({
      message: 'Report submitted for administrator review.',
      reportId: report._id.toString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
