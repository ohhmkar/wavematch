import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  preferences: {
    favoriteGenres: string[];
    favoriteArtists: string[];
    preferredMoods: string[];
    activityModes: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    preferences: {
      favoriteGenres: { type: [String], default: [] },
      favoriteArtists: { type: [String], default: [] },
      preferredMoods: { type: [String], default: [] },
      activityModes: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

export const User = mongoose.model<IUser>("User", userSchema);
