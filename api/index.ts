import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp, ensureDatabaseReady } from '../server/dist/app.js';

const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const url = req.url || '';
  if (!url.startsWith('/api/health')) {
    try {
      await ensureDatabaseReady();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Database connection failed.';
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: `Database unavailable: ${msg}. Verify MONGODB_URI and MongoDB Atlas Network Access (0.0.0.0/0).`,
        })
      );
      return;
    }
  }
  return app(req as never, res as never);
}
