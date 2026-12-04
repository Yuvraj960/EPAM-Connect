import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp, ensureDatabaseReady } from '../server/dist/app.js';

const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureDatabaseReady();
  return app(req as never, res as never);
}
