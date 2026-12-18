import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { resetDbCacheForTests, seedDefaults } from '../config/db.js';
import { clearDevEmailOutbox } from '../services/email.js';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Post } from '../models/Post.js';
import { RoommateProfile } from '../models/RoommateProfile.js';
import { Notification } from '../models/Notification.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

async function createStudentAgent(name: string, email: string, phone: string) {
  const agent = request.agent(app);
  const regRes = await agent
    .post('/api/auth/register')
    .send({
      fullName: name,
      email,
      phoneNumber: phone,
      linkedinUrl: `https://www.linkedin.com/in/${email.split('@')[0]}`,
      collegeName: 'VIT Vellore',
      hasReceivedOfferLetter: false,
      password: 'StrongPass@2027',
      confirmPassword: 'StrongPass@2027',
      acceptedTerms: true,
    })
    .expect(201);

  return { agent, userId: regRes.body.user.id as string };
}

describe('Phase 4 — Discussion Board, Roommates, Notifications & Admin Superuser', () => {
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
      Post.deleteMany({}),
      RoommateProfile.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  });

  it('supports posts, comments, likes, roommate matching consent, and notifications', async () => {
    const { agent: alice } = await createStudentAgent('Alice', 'alice4@college.edu', '9876500011');
    const { agent: bob } = await createStudentAgent('Bob', 'bob4@college.edu', '9876500012');

    // Alice shares joining info
    await alice
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'hyderabad_sattva',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    // When Bob joins Sattva, Alice receives a new_joiner notification
    await bob
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'hyderabad_sattva',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    const notifsAlice = await alice.get('/api/notifications').expect(200);
    expect(notifsAlice.body.unreadCount).toBeGreaterThanOrEqual(1);
    expect(notifsAlice.body.notifications[0].type).toBe('new_joiner');

    // Discussion post + like + comment
    const postRes = await alice
      .post('/api/posts')
      .send({
        title: 'Looking for PG near Sattva Knowledge City',
        content: 'Any good recommendations around Madhapur or Kondapur?',
        location: 'hyderabad_sattva',
        category: 'accommodation',
      })
      .expect(201);

    const postId = postRes.body.post.id;
    const likeRes = await bob.post(`/api/posts/${postId}/like`).expect(200);
    expect(likeRes.body.likesCount).toBe(1);

    await bob
      .post(`/api/posts/${postId}/comments`)
      .send({ content: 'Check out Ayyappa Society PGs!' })
      .expect(201);

    // Roommate profile respects contact visibility
    await bob
      .put('/api/roommates/me')
      .send({
        location: 'hyderabad_sattva',
        preferredLocality: 'Kondapur',
        monthlyBudget: 15000,
        roomType: '2bhk',
        moveInDate: '2027-01-10',
        foodPreference: 'vegetarian',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    const roommatesRes = await alice.get('/api/roommates?location=hyderabad_sattva').expect(200);
    expect(roommatesRes.body.roommates).toHaveLength(1);
    expect(roommatesRes.body.roommates[0].contacts.email).toBeUndefined();
    expect(roommatesRes.body.roommates[0].contacts.phoneNumber).toBeUndefined();
    expect(roommatesRes.body.roommates[0].contacts.linkedinUrl).toContain('linkedin.com');
  });

  it('grants Admin superuser access to all students across all locations and blocks students from admin endpoints', async () => {
    const { agent: alice, userId: aliceId } = await createStudentAgent(
      'Alice Unshared',
      'alice-unshared@college.edu',
      '9876500021'
    );

    // Normal student cannot access /api/admin/students
    await alice.get('/api/admin/students').expect(403);

    // Admin logs in
    const admin = request.agent(app);
    await admin
      .post('/api/auth/login')
      .send({ email: 'superuser@epamconnect.test', password: 'Super#Admin99!Secure' })
      .expect(200);

    // Admin sees Alice even though Alice has NOT shared joining info
    const allStudents = await admin.get('/api/admin/students').expect(200);
    const foundAlice = allStudents.body.students.find((s: { id: string }) => s.id === aliceId);
    expect(foundAlice).toBeTruthy();
    expect(foundAlice.email).toBe('alice-unshared@college.edu');
    expect(foundAlice.phoneNumber).toBe('+919876500021');
    expect(foundAlice.joining).toBeNull();

    // Admin bypasses directory lock without sharing joining info
    await admin.get('/api/locations/hyderabad_sattva/students').expect(200);

    // Admin can suspend Alice
    await admin
      .patch(`/api/admin/users/${aliceId}/suspend`)
      .send({ isSuspended: true })
      .expect(200);

    await alice.get('/api/users/me').expect(403);
  });
});
