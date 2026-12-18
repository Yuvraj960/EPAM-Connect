import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('Phase 3 — Student Help Markdown Resource Architecture', () => {
  it('returns the published Hyderabad accommodation guide from content/resources', async () => {
    const res = await request(app).get('/api/resources').expect(200);
    expect(Array.isArray(res.body.resources)).toBe(true);
    expect(res.body.resources.some((r: { slug: string }) => r.slug === 'hyderabad-accommodation')).toBe(
      true
    );

    const detail = await request(app).get('/api/resources/hyderabad-accommodation').expect(200);
    expect(detail.body.resource.title).toContain('Hyderabad Accommodation Guide');
    expect(detail.body.resource.markdownContent).toContain('Vedanshika Co-Living');
    expect(detail.body.resource.markdownContent).toContain('Asian Living');
  });

  it('returns 404 for unknown resource slug', async () => {
    await request(app).get('/api/resources/nonexistent-guide').expect(404);
  });
});
