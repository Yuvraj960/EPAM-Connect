import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import {
  DEFAULT_JOINING_BATCH,
  FOOD_PREFERENCES,
  ROOM_TYPES,
  type FoodPreference,
  type RoomType,
} from '@epam-connect/shared';

export interface IRoommateProfile extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  location: string;
  joiningBatch: string;
  preferredLocality: string;
  monthlyBudget: number;
  roomType: RoomType;
  moveInDate: Date;
  foodPreference: FoodPreference;
  notes: string;
  contactVisibility: {
    linkedin: boolean;
    email: boolean;
    phone: boolean;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roommateProfileSchema = new Schema<IRoommateProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    location: { type: String, required: true, trim: true, index: true },
    joiningBatch: { type: String, default: DEFAULT_JOINING_BATCH, index: true },
    preferredLocality: { type: String, required: true, trim: true, maxlength: 120 },
    monthlyBudget: { type: Number, required: true, min: 2000, max: 100000 },
    roomType: { type: String, enum: ROOM_TYPES, required: true },
    moveInDate: { type: Date, required: true },
    foodPreference: { type: String, enum: FOOD_PREFERENCES, default: 'no_preference' },
    notes: { type: String, default: '', trim: true, maxlength: 500 },
    contactVisibility: {
      linkedin: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      phone: { type: Boolean, default: false },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const RoommateProfile: Model<IRoommateProfile> =
  (mongoose.models.RoommateProfile as Model<IRoommateProfile>) ||
  mongoose.model<IRoommateProfile>('RoommateProfile', roommateProfileSchema);
