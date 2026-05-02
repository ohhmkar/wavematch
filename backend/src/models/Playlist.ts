import mongoose, { Schema, Document } from "mongoose";

export interface IPlaylist extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  trackIds: mongoose.Types.ObjectId[];
  mode: string;
  mood: string;
  createdAt: Date;
  updatedAt: Date;
}

const playlistSchema = new Schema<IPlaylist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    trackIds: [{ type: Schema.Types.ObjectId, ref: "Track" }],
    mode: { type: String, default: "" },
    mood: { type: String, default: "" },
  },
  { timestamps: true }
);

playlistSchema.index({ userId: 1 });

export const Playlist = mongoose.model<IPlaylist>("Playlist", playlistSchema);
