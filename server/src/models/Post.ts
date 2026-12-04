import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import { DEFAULT_JOINING_BATCH, DISCUSSION_CATEGORIES, type DiscussionCategory } from '@epam-connect/shared';

export interface IPostComment {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  content: string;
  createdAt: Date;
}

export interface IPost extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  content: string;
  location: string;
  joiningBatch: string;
  category: DiscussionCategory;
  likes: Types.ObjectId[];
  comments: IPostComment[];
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IPostComment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const postSchema = new Schema<IPost>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    location: { type: String, default: 'all', trim: true, index: true },
    joiningBatch: { type: String, default: DEFAULT_JOINING_BATCH, index: true },
    category: { type: String, enum: DISCUSSION_CATEGORIES, default: 'general', index: true },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    comments: [commentSchema],
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Post: Model<IPost> =
  (mongoose.models.Post as Model<IPost>) || mongoose.model<IPost>('Post', postSchema);
