import { Router } from 'express';
import { createCommentSchema, createPostSchema } from '@epam-connect/shared';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { Post } from '../models/Post.js';
import { Notification } from '../models/Notification.js';
import type { IUser } from '../models/User.js';
import { AppError } from '../middleware/error.js';

const router = Router();
router.use(authenticate);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const requester = req.authUser!;
    const isAdmin = requester.role === 'admin';
    const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const batch =
      typeof req.query.batch === 'string' && req.query.batch.trim()
        ? req.query.batch.trim()
        : requester.joiningBatch || '2027';

    const query: Record<string, unknown> = {};
    if (!isAdmin) {
      query.isHidden = false;
    }
    if (batch !== 'all') {
      query.joiningBatch = batch;
    }
    if (location && location !== 'all') {
      query.location = location;
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: rx }, { content: rx }];
    }

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate<{ userId: IUser | null }>('userId')
      .populate<{ 'comments.userId': IUser | null }>('comments.userId');

    const blockedSet = new Set((requester.blockedUsers || []).map((id) => id.toString()));

    const serialized = posts
      .filter((p) => {
        const author = p.userId as unknown as IUser | null;
        if (!author || author.isSuspended) return false;
        if (!isAdmin && blockedSet.has(author._id.toString())) return false;
        return true;
      })
      .map((p) => {
        const author = p.userId as unknown as IUser;
        return {
          id: p._id.toString(),
          title: p.title,
          content: p.content,
          location: p.location,
          joiningBatch: p.joiningBatch,
          category: p.category,
          isHidden: p.isHidden,
          author: {
            id: author._id.toString(),
            fullName: author.fullName,
            collegeName: author.collegeName,
            role: author.role,
          },
          likesCount: p.likes.length,
          likedByMe: p.likes.some((id) => id.toString() === requester._id.toString()),
          comments: p.comments
            .filter((c) => {
              const cu = c.userId as unknown as IUser | null;
              return cu && !cu.isSuspended && (isAdmin || !blockedSet.has(cu._id.toString()));
            })
            .map((c) => {
              const cu = c.userId as unknown as IUser;
              return {
                id: c._id.toString(),
                content: c.content,
                createdAt: c.createdAt,
                author: {
                  id: cu._id.toString(),
                  fullName: cu.fullName,
                  collegeName: cu.collegeName,
                },
              };
            }),
          createdAt: p.createdAt,
        };
      });

    res.json({ posts: serialized });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createPostSchema.parse(req.body);
    const user = req.authUser!;

    const post = await Post.create({
      userId: user._id,
      title: parsed.title,
      content: parsed.content,
      location: parsed.location,
      category: parsed.category,
      joiningBatch: user.joiningBatch || '2027',
    });

    res.status(201).json({
      post: {
        id: post._id.toString(),
        title: post.title,
        content: post.content,
        location: post.location,
        joiningBatch: post.joiningBatch,
        category: post.category,
        isHidden: post.isHidden,
        author: {
          id: user._id.toString(),
          fullName: user.fullName,
          collegeName: user.collegeName,
          role: user.role,
        },
        likesCount: 0,
        likedByMe: false,
        comments: [],
        createdAt: post.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/like', async (req: AuthenticatedRequest, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new AppError(404, 'Discussion post not found.');

    const uid = req.authUser!._id.toString();
    const exists = post.likes.some((id) => id.toString() === uid);
    if (exists) {
      post.likes = post.likes.filter((id) => id.toString() !== uid);
    } else {
      post.likes.push(req.authUser!._id);
    }
    await post.save();

    res.json({
      likesCount: post.likes.length,
      likedByMe: !exists,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createCommentSchema.parse(req.body);
    const post = await Post.findById(req.params.id);
    if (!post) throw new AppError(404, 'Discussion post not found.');

    const commenter = req.authUser!;
    post.comments.push({
      userId: commenter._id,
      content: parsed.content,
      createdAt: new Date(),
    } as never);
    await post.save();

    if (post.userId.toString() !== commenter._id.toString()) {
      await Notification.create({
        userId: post.userId,
        type: 'discussion_reply',
        title: 'New reply on your discussion',
        message: `${commenter.fullName} commented on "${post.title}"`,
        link: '/community',
      });
    }

    const latest = post.comments[post.comments.length - 1];
    res.status(201).json({
      comment: {
        id: latest._id.toString(),
        content: latest.content,
        createdAt: latest.createdAt,
        author: {
          id: commenter._id.toString(),
          fullName: commenter.fullName,
          collegeName: commenter.collegeName,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new AppError(404, 'Discussion post not found.');

    const isOwner = post.userId.toString() === req.authUser!._id.toString();
    if (!isOwner && req.authUser!.role !== 'admin') {
      throw new AppError(403, 'Not authorized to delete this post.');
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
