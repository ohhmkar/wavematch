import mongoose, { Schema, Document } from "mongoose";

export type ActionType = "like" | "skip" | "save" | "play";

export interface IInteraction extends Document {
  userId: mongoose.Types.ObjectId;
  trackId: mongoose.Types.ObjectId;
  actionType: ActionType;
  contextMood: string;
  sessionId: string;
  timestamp: Date;
}

const interactionSchema = new Schema<IInteraction>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  trackId: { type: Schema.Types.ObjectId, ref: "Track", required: true },
  actionType: { type: String, enum: ["like", "skip", "save", "play"], required: true },
  contextMood: { type: String, default: "" },
  sessionId: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

interactionSchema.index({ userId: 1, sessionId: 1 });
interactionSchema.index({ userId: 1, actionType: 1 });
interactionSchema.index({ trackId: 1 });

export const Interaction = mongoose.model<IInteraction>("Interaction", interactionSchema);
