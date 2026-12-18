import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('Phase 3 — Student Help Markdown Resource Architecture', () => {
  it('returns the published accommodation and joining letter guides from content/resources', async () => {
    const res = await request(app).get('/api/resources').expect(200);
    expect(Array.isArray(res.body.resources)).toBe(true);
    const slugs = res.body.resources.map((r: { slug: string }) => r.slug);
    expect(slugs).toContain('hyderabad-accommodation');
    expect(slugs).toContain('joining-letter-documentation');

    const detail = await request(app).get('/api/resources/hyderabad-accommodation').expect(200);
    expect(detail.body.resource.title).toContain('Hyderabad Accommodation Guide');
    expect(detail.body.resource.markdownContent).toContain('Vedanshika Co-Living');
    expect(detail.body.resource.markdownContent).toContain('Asian Living');

    const joiningDetail = await request(app)
      .get('/api/resources/joining-letter-documentation')
      .expect(200);
    expect(joiningDetail.body.resource.title).toContain('Joining Letter');
    expect(joiningDetail.body.resource.markdownContent).toContain('IND Personal Details');
    expect(joiningDetail.body.resource.markdownContent).toContain('attend at least one official documentation meeting');
  });

  it('returns 404 for unknown resource slug', async () => {
    await request(app).get('/api/resources/nonexistent-guide').expect(404);
  });
});
