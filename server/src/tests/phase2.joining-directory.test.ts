import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { resetDbCacheForTests, seedDefaults } from '../config/db.js';
import { clearDevEmailOutbox } from '../services/email.js';
import { User } from '../models/User.js';
import { JoiningInformation } from '../models/JoiningInformation.js';
import { Report } from '../models/Report.js';

let mongoServer: MongoMemoryServer;
const app = createApp();

async function createVerifiedAgent(opts: {
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  linkedinUrl?: string;
  hasReceivedOfferLetter?: boolean;
  offerRole?: string;
}) {
  const agent = request.agent(app);
  const regRes = await agent
    .post('/api/auth/register')
    .send({
      fullName: opts.fullName,
      email: opts.email,
      phoneNumber: opts.phoneNumber,
      linkedinUrl: opts.linkedinUrl ?? '',
      collegeName: opts.collegeName,
      hasReceivedOfferLetter: opts.hasReceivedOfferLetter ?? false,
      offerRole: opts.offerRole ?? '',
      password: 'StrongPass@2027',
      confirmPassword: 'StrongPass@2027',
      acceptedTerms: true,
    })
    .expect(201);

  return { agent, userId: regRes.body.user.id as string };
}

describe('Phase 2 — Joining Information, Directory Lock, Privacy Projection & Reporting', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.ADMIN_EMAIL = 'admin@epamconnect.test';
    process.env.ADMIN_PASSWORD = 'Admin#Super99!Strong';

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
      Report.deleteMany({}),
    ]);
  });

  it('keeps new students hidden by default and locks directory endpoints until joining info is shared', async () => {
    const { agent: alice } = await createVerifiedAgent({
      fullName: 'Alice Nair',
      email: 'alice@college.edu',
      phoneNumber: '9876500001',
      collegeName: 'NIT Calicut',
      linkedinUrl: 'https://www.linkedin.com/in/alice-nair',
    });

    // Public locations show 0 shared
    const locRes = await request(app).get('/api/locations').expect(200);
    expect(locRes.body.locations.every((l: { sharedCount: number }) => l.sharedCount === 0)).toBe(
      true
    );

    // Directory is locked for Alice
    const lockedRes = await alice.get('/api/locations/hyderabad_sattva/students').expect(403);
    expect(lockedRes.body.code).toBe('JOINING_INFO_REQUIRED');
  });

  it('enforces >=1 contact method, inline LinkedIn editing, strict API contact projection, cross-location viewing, and withdrawal', async () => {
    const { agent: alice, userId: aliceId } = await createVerifiedAgent({
      fullName: 'Alice Nair',
      email: 'alice@college.edu',
      phoneNumber: '9876500001',
      collegeName: 'NIT Calicut',
      linkedinUrl: '',
    });

    const { agent: bob, userId: bobId } = await createVerifiedAgent({
      fullName: 'Bob Patel',
      email: 'bob@college.edu',
      phoneNumber: '9876500002',
      collegeName: 'DAIICT',
      linkedinUrl: 'https://www.linkedin.com/in/bob-patel',
      hasReceivedOfferLetter: true,
      offerRole: 'Junior Software Test Automation Engineer',
    });

    // Reject if no contact method is selected
    await alice
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'hyderabad_sattva',
        contactVisibility: { linkedin: false, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(400);

    // Reject if only LinkedIn is checked but LinkedIn URL is still empty
    await alice
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'hyderabad_sattva',
        linkedinUrl: '',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(400);

    // Alice adds LinkedIn inline inside Share Joining form
    const shareAlice = await alice
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-15',
        location: 'hyderabad_sattva',
        linkedinUrl: 'https://www.linkedin.com/in/alice-nair',
        contactVisibility: { linkedin: true, email: false, phone: false },
        consentConfirmed: true,
      })
      .expect(200);
    expect(shareAlice.body.user.linkedinUrl).toBe('https://www.linkedin.com/in/alice-nair');

    // Bob shares for Chennai with ONLY email visible (LinkedIn & Phone hidden!)
    await bob
      .post('/api/joining/share')
      .send({
        joiningDate: '2027-01-20',
        location: 'chennai',
        linkedinUrl: 'https://www.linkedin.com/in/bob-patel',
        contactVisibility: { linkedin: false, email: true, phone: false },
        consentConfirmed: true,
      })
      .expect(200);

    // Alice (Sattva) can also view Chennai directory since she shared her own info
    const chennaiRes = await alice.get('/api/locations/chennai/students').expect(200);
    expect(chennaiRes.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(chennaiRes.body.students).toHaveLength(1);
    expect(chennaiRes.body.students[0].fullName).toBe('Bob Patel');
    expect(chennaiRes.body.students[0].hasReceivedOfferLetter).toBe(true);
    expect(chennaiRes.body.students[0].offerRole).toBe(
      'Junior Software Test Automation Engineer'
    );
    // Strict projection check: ONLY email is present
    expect(chennaiRes.body.students[0].contacts).toEqual({
      email: 'bob@college.edu',
    });
    expect(chennaiRes.body.students[0].contacts.phoneNumber).toBeUndefined();
    expect(chennaiRes.body.students[0].contacts.linkedinUrl).toBeUndefined();
    expect(chennaiRes.body.students[0].passwordHash).toBeUndefined();

    // Alice reports Bob
    await alice
      .post('/api/reports')
      .send({
        targetType: 'user',
        targetId: bobId,
        reason: 'Misleading joining information',
        details: 'Test report',
      })
      .expect(201);

    // Alice withdraws joining info -> her account works, directory re-locks, and Bob no longer sees her in Sattva
    await alice.delete('/api/joining/me').expect(200);
    await alice.get('/api/users/me').expect(200);
    const relocked = await alice.get('/api/locations/hyderabad_sattva/students').expect(403);
    expect(relocked.body.code).toBe('JOINING_INFO_REQUIRED');

    const sattvaForBob = await bob.get('/api/locations/hyderabad_sattva/students').expect(200);
    expect(sattvaForBob.body.students).toHaveLength(0);
    expect(aliceId).toBeTruthy();
  });
});
