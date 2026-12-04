import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import { DEFAULT_JOINING_BATCH } from '@epam-connect/shared';

export interface IJoiningInformation extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  joiningBatch: string;
  joiningDate: Date;
  location: string;
  contactVisibility: {
    linkedin: boolean;
    email: boolean;
    phone: boolean;
  };
  isShared: boolean;
  consentAcceptedAt?: Date | null;
  sharedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const joiningInformationSchema = new Schema<IJoiningInformation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    joiningBatch: { type: String, default: DEFAULT_JOINING_BATCH, index: true },
    joiningDate: { type: Date, required: true, index: true },
    location: { type: String, required: true, trim: true, index: true },
    contactVisibility: {
      linkedin: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      phone: { type: Boolean, default: false },
    },
    isShared: { type: Boolean, default: false, index: true },
    consentAcceptedAt: { type: Date, default: null },
    sharedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

joiningInformationSchema.index({ location: 1, joiningBatch: 1, isShared: 1 });

export const JoiningInformation: Model<IJoiningInformation> =
  (mongoose.models.JoiningInformation as Model<IJoiningInformation>) ||
  mongoose.model<IJoiningInformation>('JoiningInformation', joiningInformationSchema);
