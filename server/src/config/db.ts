import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { INITIAL_LOCATIONS } from '@epam-connect/shared';
import { getEnv } from './env.js';
import { Location } from '../models/Location.js';
import { User } from '../models/User.js';
import { Announcement } from '../models/Announcement.js';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  seeded: boolean;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __mongooseCache?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.__mongooseCache || {
  conn: null,
  promise: null,
  seeded: false,
};

globalForMongoose.__mongooseCache = cache;

export async function seedDefaults(): Promise<void> {
  // 1. Seed initial 4 joining locations idempotently
  for (const loc of INITIAL_LOCATIONS) {
    await Location.updateOne(
      { slug: loc.slug },
      { $setOnInsert: { ...loc, isActive: true } },
      { upsert: true }
    );
  }

  // 2. Bootstrap Admin superuser from environment variables (idempotent)
  const env = getEnv();
  if (
    env.adminEmail &&
    env.adminPassword &&
    env.adminPassword !== 'ReplaceWithAStrongAdminPassword123!'
  ) {
    const existing = await User.findOne({ email: env.adminEmail }).select('+passwordHash');
    if (!existing) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await User.create({
        fullName: env.adminFullName,
        email: env.adminEmail,
        phoneNumber: '+919999999999',
        linkedinUrl: '',
        collegeName: 'EPAM Connect Administration',
        passwordHash,
        role: 'admin',
        emailVerified: true,
        joiningBatch: '2027',
      });
    } else if (existing.role !== 'admin') {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      existing.role = 'admin';
      existing.emailVerified = true;
      existing.passwordHash = passwordHash;
      await existing.save();
    }
  }

  // 3. Seed one initial community announcement if collection is empty
  const annCount = await Announcement.countDocuments();
  if (annCount === 0) {
    await Announcement.create({
      title: 'Welcome to EPAM Connect (Batch 2027)',
      body: 'Share your joining information to unlock office location directories and connect with fellow selected students. Remember: this is an independent student community platform.',
      location: 'all',
      joiningBatch: '2027',
      isPinned: true,
    });
  }
}

export async function ensureDatabaseReady(uriOverride?: string): Promise<typeof mongoose> {
  const env = getEnv();
  const uri = uriOverride || env.mongodbUri;

  if (cache.conn && mongoose.connection.readyState === 1) {
    if (!cache.seeded) {
      await seedDefaults();
      cache.seeded = true;
    }
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  if (!cache.seeded) {
    await seedDefaults();
    cache.seeded = true;
  }
  return cache.conn;
}

export function resetDbCacheForTests(): void {
  cache.conn = null;
  cache.promise = null;
  cache.seeded = false;
}
