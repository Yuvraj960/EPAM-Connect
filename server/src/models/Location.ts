import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface ILocation extends Document {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  city: string;
  officeCode: string;
  description: string;
  addressHint: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const locationSchema = new Schema<ILocation>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    officeCode: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    addressHint: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export const Location: Model<ILocation> =
  (mongoose.models.Location as Model<ILocation>) ||
  mongoose.model<ILocation>('Location', locationSchema);
