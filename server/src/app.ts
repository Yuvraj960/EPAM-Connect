import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getEnv } from './config/env.js';
import { ensureDatabaseReady } from './config/db.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import statsRoutes from './routes/stats.js';
import joiningRoutes from './routes/joining.js';
import locationRoutes from './routes/locations.js';
import reportRoutes from './routes/reports.js';
import resourceRoutes from './routes/resources.js';
import postRoutes from './routes/posts.js';
import roommateRoutes from './routes/roommates.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';

export { ensureDatabaseReady };

export function createApp() {
  const env = getEnv();
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: env.isProd ? [env.appUrl] : [env.appUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  app.get('/api/health', async (_req, res) => {
    const hasMongoUri = Boolean(process.env.MONGODB_URI);
    let dbError: string | null = null;
    try {
      await ensureDatabaseReady();
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database connection error';
    }
    res.status(dbError ? 503 : 200).json({
      status: dbError ? 'degraded' : 'ok',
      service: 'epam-connect-api',
      hasMongoUri,
      dbConnected: !dbError,
      ...(dbError ? { dbError } : {}),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/joining', joiningRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/roommates', roommateRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);

  return app;
}
