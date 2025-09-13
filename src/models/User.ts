import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  userId: string;
  createdAt: Date;
  lastVisit: Date;
  email?: string;
  preferences?: {
    theme?: string;
    language?: string;
  };
}

const UserSchema: Schema = new Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  lastVisit: {
    type: Date,
    default: Date.now,
  },
  email: {
    type: String,
    sparse: true, // Allow multiple null values
  },
  preferences: {
    theme: {
      type: String,
      default: 'light',
    },
    language: {
      type: String,
      default: 'en',
    },
  },
});

// Update lastVisit on every save
UserSchema.pre('save', function(next) {
  this.lastVisit = new Date();
  next();
});

// Avoid re-compilation during development
export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);