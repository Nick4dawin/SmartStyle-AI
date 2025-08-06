import mongoose, { Schema, Document } from 'mongoose';
import { User as UserType } from '../types/auth.js';

export interface UserDocument extends Omit<UserType, '_id'>, Document {}

const userSchema = new Schema<UserDocument>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: function(this: UserDocument) {
      return !this.googleId;
    },
  },
  googleId: {
    type: String,
    sparse: true,
    unique: true,
  },
  profile: {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatar: {
      type: String,
    },
    preferences: {
      style: String,
      bodyType: String,
      preferredColors: [String],
      climate: String,
    },
  },
}, {
  timestamps: true,
});

// Remove sensitive data when converting to JSON
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.passwordHash;
  return user;
};

export const User = mongoose.model<UserDocument>('User', userSchema);