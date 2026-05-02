import { Router, Request, Response, NextFunction } from "express";
import { Track } from "../models/Track";
import { optionalAuth } from "../middleware/auth";
import { enrichTracksWithCovers } from "../services/enrichment";

export const trackRouter = Router();

// GET /api/tracks/search?q=
trackRouter.get("/search", optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log(`[API] Search Request: q=${req.query.q}`);
    const query = (req.query.q as string) || "";
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const skip = (page - 1) * limit;

    if (!query.trim()) {
      res.json({ data: [], pagination: { page, limit, total: 0 } });
      return;
    }

    const regexQuery = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), "i"); // escape regex chars
    const pipeline = [
      { 
        $match: { 
          $or: [
            { title: regexQuery },
            { artist: regexQuery },
            { album: regexQuery }
          ]
        } 
      },
      { $sort: { popularity: -1 } as Record<string, 1 | -1> },
      {
        $group: {
          _id: {
            title: { $toLower: "$title" },
            artist: { $toLower: "$artist" }
          },
          doc: { $first: "$$ROOT" }
        }
      },
      { $replaceRoot: { newRoot: "$doc" } },
      { $sort: { popularity: -1 } as Record<string, 1 | -1> }
    ];

    const [tracks, countResult] = await Promise.all([
      Track.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]),
      Track.aggregate([...pipeline, { $count: "total" }])
    ]);

    const total = countResult[0]?.total || 0;

    const enrichedTracks = await enrichTracksWithCovers(tracks);

    res.json({ data: enrichedTracks, pagination: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks/:id
trackRouter.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const track = await Track.findById(req.params.id).lean();
    if (!track) {
      res.status(404).json({ error: { message: "Track not found" } });
      return;
    }
    const [enrichedTrack] = await enrichTracksWithCovers([track]);
    res.json({ data: enrichedTrack });
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks/:id/preview - Proxy for iTunes preview to bypass CORS
trackRouter.get("/:id/preview", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const track = await Track.findById(req.params.id).lean();
    if (!track) {
      res.status(404).json({ error: { message: "Track not found" } });
      return;
    }
    
    // Dynamic import to use the backend rate-limited iTunes service
    const { fetchiTunesMetadata } = await import("../services/itunes");
    const itunesData = await fetchiTunesMetadata(track.artist, track.title);
    
    if (itunesData?.previewUrl) {
      // Save it to the db for future use
      await Track.findByIdAndUpdate(track._id, { previewUrl: itunesData.previewUrl });
      res.json({ previewUrl: itunesData.previewUrl });
    } else {
      res.status(404).json({ error: { message: "No preview found" } });
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks — paginated browse with optional filters
trackRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (req.query.genre) filter.genre = req.query.genre;
    if (req.query.artist) filter.artist = req.query.artist;
    if (req.query.yearFrom || req.query.yearTo) {
      filter.releaseYear = {};
      if (req.query.yearFrom) filter.releaseYear.$gte = parseInt(req.query.yearFrom as string);
      if (req.query.yearTo) filter.releaseYear.$lte = parseInt(req.query.yearTo as string);
    }

    const [tracks, total] = await Promise.all([
      Track.find(filter).sort({ popularity: -1 }).skip(skip).limit(limit).lean(),
      Track.countDocuments(filter),
    ]);

    const enrichedTracks = await enrichTracksWithCovers(tracks);

    res.json({ data: enrichedTracks, pagination: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});
