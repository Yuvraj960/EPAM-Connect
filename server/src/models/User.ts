import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import {
  DEFAULT_JOINING_BATCH,
  OFFER_ROLES,
  USER_ROLES,
  type OfferRole,
  type UserRole,
} from '@epam-connect/shared';

export interface IUser extends Document {
  _id: Types.ObjectId;
  fullName: string;
  email: string;
  phoneNumber: string;
  linkedinUrl: string;
  collegeName: string;
  avatarUrl: string;
  passwordHash: string;
  role: UserRole;
  hasReceivedOfferLetter: boolean;
  offerRole: OfferRole | '';
  emailVerified: boolean;
  verificationTokenHash?: string | null;
  verificationTokenExpires?: Date | null;
  resetTokenHash?: string | null;
  resetTokenExpires?: Date | null;
  isProfileHidden: boolean;
  isSuspended: boolean;
  blockedUsers: Types.ObjectId[];
  joiningBatch: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phoneNumber: { type: String, required: true, trim: true },
    linkedinUrl: { type: String, default: '', trim: true },
    collegeName: { type: String, required: true, trim: true, maxlength: 120 },
    avatarUrl: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'student', index: true },
    hasReceivedOfferLetter: { type: Boolean, default: false },
    offerRole: { type: String, enum: ['', ...OFFER_ROLES], default: '' },
    emailVerified: { type: Boolean, default: false },
    verificationTokenHash: { type: String, default: null, select: false },
    verificationTokenExpires: { type: Date, default: null, select: false },
    resetTokenHash: { type: String, default: null, select: false },
    resetTokenExpires: { type: Date, default: null, select: false },
    isProfileHidden: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    joiningBatch: { type: String, default: DEFAULT_JOINING_BATCH, index: true },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', userSchema);
