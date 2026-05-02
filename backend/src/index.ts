import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { authRouter } from "./routes/authRoutes";
import { trackRouter } from "./routes/trackRoutes";
import { playlistRouter } from "./routes/playlistRoutes";
import { eventRouter } from "./routes/eventRoutes";
import { recommendationRouter } from "./routes/recommendationRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───
app.use(cors({ origin: process.env.CORS_ORIGIN || "*", credentials: true }));
app.use(express.json({ limit: "10mb" }));

// ─── Health Check ───
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "backend", timestamp: new Date().toISOString() });
});

// ─── Routes ───
app.use("/api/auth", authRouter);
app.use("/api/tracks", trackRouter);
app.use("/api/playlists", playlistRouter);
app.use("/api/events", eventRouter);
app.use("/api/recommendations", recommendationRouter);

// ─── Error Handler ───
app.use(errorHandler);

// ─── Start ───
async function start() {
  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/wavematch";
  try {
    await mongoose.connect(mongoUri);
    console.log("✓ Connected to MongoDB");
  } catch (err) {
    console.error("✗ MongoDB connection failed:", err);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`✓ Backend running on port ${PORT}`);
  });
}

start();
