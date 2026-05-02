import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import { Playlist } from "../models/Playlist";
import { validate } from "../middleware/validate";
import { authenticate, AuthRequest } from "../middleware/auth";
import { enrichTracksWithCovers } from "../services/enrichment";

export const playlistRouter = Router();

const createPlaylistSchema = z.object({
  name: z.string().min(1).max(200),
  trackIds: z.array(z.string()).default([]),
  mode: z.string().optional().default(""),
  mood: z.string().optional().default(""),
});

const updatePlaylistSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  trackIds: z.array(z.string()).optional(),
  mode: z.string().optional(),
  mood: z.string().optional(),
});

// POST /api/playlists
playlistRouter.post("/", authenticate, validate(createPlaylistSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const playlist = await Playlist.create({ ...req.body, userId: req.userId });
    res.status(201).json({ data: playlist });
  } catch (err) {
    next(err);
  }
});

// GET /api/playlists — user's playlists
playlistRouter.get("/", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const playlists = await Playlist.find({ userId: req.userId })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ data: playlists });
  } catch (err) {
    next(err);
  }
});

// GET /api/playlists/:id
playlistRouter.get("/:id", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const playlist = await Playlist.findOne({ _id: req.params.id, userId: req.userId })
      .populate("trackIds")
      .lean();
    if (!playlist) {
      res.status(404).json({ error: { message: "Playlist not found" } });
      return;
    }
    
    if (playlist.trackIds && Array.isArray(playlist.trackIds)) {
      playlist.trackIds = await enrichTracksWithCovers(playlist.trackIds as any[]);
    }
    
    res.json({ data: playlist });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/playlists/:id
playlistRouter.patch("/:id", authenticate, validate(updatePlaylistSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const playlist = await Playlist.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { new: true }
    ).lean();
    if (!playlist) {
      res.status(404).json({ error: { message: "Playlist not found" } });
      return;
    }
    res.json({ data: playlist });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id
playlistRouter.delete("/:id", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await Playlist.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!result) {
      res.status(404).json({ error: { message: "Playlist not found" } });
      return;
    }
    res.json({ data: { message: "Playlist deleted" } });
  } catch (err) {
    next(err);
  }
});
