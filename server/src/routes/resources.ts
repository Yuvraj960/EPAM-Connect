import { Router } from 'express';
import { getPublishedResourceBySlug, listPublishedResources } from '../services/resources.js';
import { AppError } from '../middleware/error.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const resources = await listPublishedResources();
    res.json({ resources });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const resource = await getPublishedResourceBySlug(req.params.slug);
    if (!resource) {
      throw new AppError(404, 'Resource guide not found.');
    }
    res.json({ resource });
  } catch (err) {
    next(err);
  }
});

export default router;
