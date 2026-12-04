import { createApp, ensureDatabaseReady } from './app.js';
import { getEnv } from './config/env.js';

async function start() {
  const env = getEnv();
  await ensureDatabaseReady();
  const app = createApp();
  app.listen(env.port, () => {
    console.info(`EPAM Connect API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start EPAM Connect API:', err);
  process.exit(1);
});
