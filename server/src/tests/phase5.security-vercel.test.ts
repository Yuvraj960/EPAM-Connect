import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { resetDbCacheForTests, seedDefaults } from '../config/db.js';
import { clearDevEmailOutbox } from '../services/email.js';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

async function verifiedAgent(name: string, email: string, phone: string) {
  const agent = request.agent(app);
  const regRes = await agent
    .post('/api/auth/register')
    .send({
      fullName: name,
      email,
      phoneNumber: phone,
      linkedinUrl: `https://www.linkedin.com/in/${email.split('@')[0]}`,
      collegeName: 'NIT Trichy',
      hasReceivedOfferLetter: false,
      password: 'StrongPass@2027',
      confirmPassword: 'StrongPass@2027',
      acceptedTerms: true,
    })
    .expect(201);

  return { agent, userId: regRes.body.user.id as string };
}

describe('Phase 5 — Security, NoSQL Injection Defense, Blocking & Hidden Profiles', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.ADMIN_EMAIL = 'superuser@epamconnect.test';
    process.env.ADMIN_PASSWORD = 'Super#Admin99!Secure';

    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await seedDefaults();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    resetDbCacheForTests();
  });

  beforeEach(async () => {
    clearDevEmailOutbox();
    await Promise.all([
      User.deleteMany({ role: 'student' }),
      JoiningInformation.deleteMany({}),
    ]);
  });

  it('rejects unauthenticated requests to all protected APIs and blocks NoSQL operator injection', async () => {
    await request(app).get('/api/users/me').expect(401);
    await request(app).get('/api/joining/me').expect(401);
    await request(app).get('/api/locations/hyderabad_sattva/students').expect(401);
    await request(app).get('/api/posts').expect(401);
    await request(app).get('/api/roommates').expect(401);
    await request(app).get('/api/notifications').expect(401);
    await request(app).get('/api/admin/students').expect(401);

    // NoSQL operator injection attempt rejected by Zod validation
    await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: '' } })
      .expect(400);
  });

  it('excludes hidden profiles and blocked users from regular directories while preserving admin visibility', async () => {
    const { agent: alice } = await verifiedAgent('Alice', 'alice5@college.edu', '9876500031');
    const { agent: bob, userId: bobId } = await verifiedAgent(
      'Bob',
      'bob5@college.edu',
      '9876500032'
    );

    await alice
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'coimbatore',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    await bob
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'coimbatore',
        contactVisibility: { linkedin: true, email: true, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    // Alice blocks Bob -> Bob disappears from Alice's directory view
    await alice.post(`/api/users/me/block/${bobId}`).expect(200);
    const afterBlock = await alice.get('/api/locations/coimbatore/students').expect(200);
    expect(afterBlock.body.students.some((s: { id: string }) => s.id === bobId)).toBe(false);

    // Unblock Bob, then Bob hides profile -> Bob disappears from directory
    await alice.delete(`/api/users/me/block/${bobId}`).expect(200);
    await bob.patch('/api/users/me/visibility').send({ isProfileHidden: true }).expect(200);

    const afterHide = await alice.get('/api/locations/coimbatore/students').expect(200);
    expect(afterHide.body.students.some((s: { id: string }) => s.id === bobId)).toBe(false);

    // Admin still sees Bob in Superuser Console
    const admin = request.agent(app);
    await admin
      .post('/api/auth/login')
      .send({ email: 'superuser@epamconnect.test', password: 'Super#Admin99!Secure' })
      .expect(200);
    const adminView = await admin.get('/api/admin/students').expect(200);
    const bobAdmin = adminView.body.students.find((s: { id: string }) => s.id === bobId);
    expect(bobAdmin).toBeTruthy();
    expect(bobAdmin.isProfileHidden).toBe(true);
  });
});
