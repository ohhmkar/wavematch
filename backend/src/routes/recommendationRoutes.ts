import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import { Track } from "../models/Track";
import { Interaction } from "../models/Interaction";
import { validate } from "../middleware/validate";
import { optionalAuth, AuthRequest } from "../middleware/auth";
import { enrichTracksWithCovers } from "../services/enrichment";

export const recommendationRouter = Router();

const recommendSchema = z.object({
  seedTrackId: z.string().min(1),
  mood: z.string().optional().default(""),
  activityMode: z.string().optional().default(""),
  noveltySlider: z.number().min(0).max(100).optional().default(50),
  sessionId: z.string().optional().default(""),
  limit: z.number().min(1).max(50).optional().default(20),
});

const playlistSchema = z.object({
  seedTrackId: z.string().min(1),
  mood: z.string().optional().default(""),
  activityMode: z.string().optional().default(""),
  count: z.number().min(5).max(20).optional().default(10),
});

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://ml-service:8000";

// POST /api/recommendations
recommendationRouter.post("/", optionalAuth, validate(recommendSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { seedTrackId, mood, activityMode, noveltySlider, sessionId, limit } = req.body;

    // Fetch seed track
    const seedTrack = await Track.findById(seedTrackId).lean();
    if (!seedTrack) {
      res.status(404).json({ error: { message: "Seed track not found" } });
      return;
    }

    // Pre-filter candidates (same genre or popular, cap at 500)
    const candidates = await Track.find({
      _id: { $ne: seedTrackId },
      $or: [
        { genre: seedTrack.genre },
        { popularity: { $gte: 30 } },
      ],
    })
      .limit(500)
      .lean();

    // Fetch user's session feedback if authenticated
    let feedbackHistory: any[] = [];
    if (req.userId && sessionId) {
      feedbackHistory = await Interaction.find({ userId: req.userId, sessionId }).lean();
    }

    // Call ML service
    try {
      const mlResponse = await fetch(`${ML_SERVICE_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seed_features: seedTrack.audioFeatures,
          seed_genre: seedTrack.genre,
          seed_artist: seedTrack.artist,
          candidates: candidates.map((t) => ({
            id: t._id.toString(),
            title: t.title,
            artist: t.artist,
            album: t.album,
            genre: t.genre,
            subgenre: t.subgenre,
            releaseYear: t.releaseYear,
            duration: t.duration,
            popularity: t.popularity,
            coverArtUrl: t.coverArtUrl,
            audioFeatures: t.audioFeatures,
          })),
          mood,
          activity_mode: activityMode,
          novelty: noveltySlider / 100,
          feedback_history: feedbackHistory.map((f) => ({
            trackId: f.trackId.toString(),
            actionType: f.actionType,
          })),
          limit,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (mlResponse.ok) {
        const mlData = (await mlResponse.json()) as any;
        const enrichedRecommendations = await enrichTracksWithCovers(mlData.recommendations);
        res.json({ data: enrichedRecommendations, seed: seedTrack });
        return;
      }
    } catch {
      // ML service unavailable — fallback below
    }

    // Fallback: popularity-based sort
    const fallback = candidates
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, limit)
      .map((t) => ({
        ...t,
        score: t.popularity / 100,
        explanation: "Popular track in the same genre",
      }));

    res.json({ data: fallback, seed: seedTrack, fallback: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/recommendations/playlist
recommendationRouter.post("/playlist", optionalAuth, validate(playlistSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { seedTrackId, mood, activityMode, count } = req.body;

    const seedTrack = await Track.findById(seedTrackId).lean();
    if (!seedTrack) {
      res.status(404).json({ error: { message: "Seed track not found" } });
      return;
    }

    const candidates = await Track.find({
      _id: { $ne: seedTrackId },
      $or: [
        { genre: seedTrack.genre },
        { popularity: { $gte: 20 } },
      ],
    })
      .limit(500)
      .lean();

    try {
      const mlResponse = await fetch(`${ML_SERVICE_URL}/recommend/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seed_features: seedTrack.audioFeatures,
          seed_genre: seedTrack.genre,
          seed_artist: seedTrack.artist,
          candidates: candidates.map((t) => ({
            id: t._id.toString(),
            title: t.title,
            artist: t.artist,
            album: t.album,
            genre: t.genre,
            subgenre: t.subgenre,
            releaseYear: t.releaseYear,
            popularity: t.popularity,
            coverArtUrl: t.coverArtUrl,
            audioFeatures: t.audioFeatures,
          })),
          mood,
          activity_mode: activityMode,
          limit: count,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (mlResponse.ok) {
        const mlData = (await mlResponse.json()) as any;
        const enrichedRecommendations = await enrichTracksWithCovers(mlData.recommendations);
        res.json({ data: enrichedRecommendations, seed: seedTrack });
        return;
      }
    } catch {
      // fallback
    }

    const fallback = candidates
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, count)
      .map((t) => ({
        ...t,
        score: t.popularity / 100,
        explanation: "Popular track in the same genre",
      }));

    res.json({ data: fallback, seed: seedTrack, fallback: true });
  } catch (err) {
    next(err);
  }
});
