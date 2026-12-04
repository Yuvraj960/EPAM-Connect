import { Router } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.authUser!._id;
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(25).lean(),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    res.json({
      unreadCount,
      notifications: notifications.map((n) => ({
        id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        isRead: n.isRead,
        createdAt: n.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req: AuthenticatedRequest, res, next) => {
  try {
    await Notification.updateMany({ userId: req.authUser!._id, isRead: false }, { isRead: true });
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req: AuthenticatedRequest, res, next) => {
  try {
    await Notification.updateOne(
      { _id: req.params.id, userId: req.authUser!._id },
      { isRead: true }
    );
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
});

export default router;
