import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('Phase 3 — Student Help Markdown Resource Architecture', () => {
  it('returns an empty published resources list initially until PRs add Markdown files', async () => {
    const res = await request(app).get('/api/resources').expect(200);
    expect(Array.isArray(res.body.resources)).toBe(true);
    expect(res.body.resources).toHaveLength(0);
  });

  it('returns 404 for unknown resource slug', async () => {
    await request(app).get('/api/resources/nonexistent-guide').expect(404);
  });
});
