import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { resetDbCacheForTests, seedDefaults } from '../config/db.js';
import { clearDevEmailOutbox, getDevEmailLinks } from '../services/email.js';
import { User } from '../models/User.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

describe('Phase 1 — Foundation, Auth, Email Verification, Admin Bootstrap & Profile', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.ADMIN_EMAIL = 'superuser@epamconnect.test';
    process.env.ADMIN_PASSWORD = 'Super#Admin99!Secure';
    process.env.ADMIN_FULL_NAME = 'Root Admin';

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
    delete process.env.REQUIRE_EMAIL_VERIFICATION;
    clearDevEmailOutbox();
    await User.deleteMany({ role: 'student' });
  });

  it('seeds 4 initial locations and env-configured Admin superuser', async () => {
    const res = await request(app).get('/api/stats/public').expect(200);
    expect(res.body.locations).toHaveLength(4);
    expect(res.body.locations.map((l: { slug: string }) => l.slug)).toEqual([
      'hyderabad_sattva',
      'hyderabad_gowra',
      'coimbatore',
      'chennai',
    ]);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'superuser@epamconnect.test',
        password: 'Super#Admin99!Secure',
      })
      .expect(200);

    expect(adminLogin.body.user.role).toBe('admin');
    expect(adminLogin.body.user.passwordHash).toBeUndefined();
  });

  it('registers and logs in immediately when email verification is disabled, while supporting profile & password reset', async () => {
    // Reject weak password / invalid phone
    await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Aarav Sharma',
        email: 'aarav@college.edu',
        phoneNumber: '12345',
        collegeName: 'PEC Chandigarh',
        password: 'weak',
        confirmPassword: 'weak',
        acceptedTerms: true,
      })
      .expect(400);

    // Reject missing mandatory hasReceivedOfferLetter or Yes without role
    await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Aarav Sharma',
        email: 'aarav@college.edu',
        phoneNumber: '9876543210',
        collegeName: 'PEC Chandigarh',
        password: 'StrongPass@2027',
        confirmPassword: 'StrongPass@2027',
        acceptedTerms: true,
      })
      .expect(400);

    await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Aarav Sharma',
        email: 'aarav@college.edu',
        phoneNumber: '9876543210',
        collegeName: 'PEC Chandigarh',
        hasReceivedOfferLetter: true,
        offerRole: '',
        password: 'StrongPass@2027',
        confirmPassword: 'StrongPass@2027',
        acceptedTerms: true,
      })
      .expect(400);

    // Register valid student (verification disabled by default)
    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Aarav Sharma',
        email: 'aarav@college.edu',
        phoneNumber: '9876543210',
        linkedinUrl: 'https://www.linkedin.com/in/aarav-sharma',
        collegeName: 'PEC Chandigarh',
        hasReceivedOfferLetter: false,
        password: 'StrongPass@2027',
        confirmPassword: 'StrongPass@2027',
        acceptedTerms: true,
      })
      .expect(201);

    expect(reg.body.user.email).toBe('aarav@college.edu');
    expect(reg.body.user.phoneNumber).toBe('+919876543210');
    expect(reg.body.user.hasReceivedOfferLetter).toBe(false);
    expect(reg.body.user.offerRole).toBe('');
    expect(reg.body.requiresVerification).toBe(false);
    expect(reg.body.user.emailVerified).toBe(true);
    expect(reg.body.user.passwordHash).toBeUndefined();

    // Duplicate email rejected
    await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Aarav Duplicate',
        email: 'aarav@college.edu',
        phoneNumber: '9876543211',
        collegeName: 'PEC Chandigarh',
        hasReceivedOfferLetter: false,
        password: 'StrongPass@2027',
        confirmPassword: 'StrongPass@2027',
        acceptedTerms: true,
      })
      .expect(409);

    // Login succeeds directly without email verification step
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .send({ email: 'aarav@college.edu', password: 'StrongPass@2027' })
      .expect(200);
    expect(loginRes.body.user.emailVerified).toBe(true);
    expect(loginRes.body.joining).toBeNull();

    // Update profile including Offer Letter Yes + Role
    const updateRes = await agent
      .put('/api/users/me')
      .send({
        fullName: 'Aarav K. Sharma',
        phoneNumber: '+919876543210',
        linkedinUrl: 'https://linkedin.com/in/aarav-k-sharma',
        collegeName: 'Punjab Engineering College',
        avatarUrl: '',
        hasReceivedOfferLetter: true,
        offerRole: 'Junior Software Engineer',
      })
      .expect(200);
    expect(updateRes.body.user.fullName).toBe('Aarav K. Sharma');
    expect(updateRes.body.user.hasReceivedOfferLetter).toBe(true);
    expect(updateRes.body.user.offerRole).toBe('Junior Software Engineer');

    await agent
      .patch('/api/users/me/visibility')
      .send({ isProfileHidden: true })
      .expect(200);

    // Forgot & reset password
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'aarav@college.edu' })
      .expect(200);

    const resetLink = getDevEmailLinks('aarav@college.edu')?.resetLink;
    const resetToken = new URL(resetLink!).searchParams.get('token');
    await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: resetToken,
        password: 'NewStrongPass@2027',
        confirmPassword: 'NewStrongPass@2027',
      })
      .expect(200);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav@college.edu', password: 'NewStrongPass@2027' })
      .expect(200);

    // Delete account
    await agent.delete('/api/users/me').expect(200);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav@college.edu', password: 'NewStrongPass@2027' })
      .expect(401);
  });

  it('preserves email verification flow when REQUIRE_EMAIL_VERIFICATION=true', async () => {
    process.env.REQUIRE_EMAIL_VERIFICATION = 'true';

    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Verified Later',
        email: 'verify-later@college.edu',
        phoneNumber: '9876543299',
        collegeName: 'PEC Chandigarh',
        hasReceivedOfferLetter: true,
        offerRole: 'Junior Software Test Automation Engineer',
        password: 'StrongPass@2027',
        confirmPassword: 'StrongPass@2027',
        acceptedTerms: true,
      })
      .expect(201);

    expect(reg.body.requiresVerification).toBe(true);
    expect(reg.body.user.emailVerified).toBe(false);

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ email: 'verify-later@college.edu', password: 'StrongPass@2027' })
      .expect(403);
    expect(blocked.body.code).toBe('EMAIL_NOT_VERIFIED');

    const links = getDevEmailLinks('verify-later@college.edu');
    const token = new URL(links!.verificationLink!).searchParams.get('token');
    await request(app).get(`/api/auth/verify-email?token=${token}`).expect(200);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'verify-later@college.edu', password: 'StrongPass@2027' })
      .expect(200);
  });

  it('defaults existing users without offer-letter fields to No (false)', async () => {
    const legacy = await User.collection.insertOne({
      fullName: 'Legacy Student',
      email: 'legacy@college.edu',
      phoneNumber: '+919876543288',
      linkedinUrl: '',
      collegeName: 'Legacy College',
      passwordHash: 'irrelevant',
      role: 'student',
      emailVerified: true,
      isProfileHidden: false,
      isSuspended: false,
      blockedUsers: [],
      joiningBatch: '2027',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const loaded = await User.findById(legacy.insertedId);
    expect(loaded).toBeTruthy();
    expect(loaded!.hasReceivedOfferLetter).toBe(false);
    expect(loaded!.offerRole).toBe('');
  });
});
