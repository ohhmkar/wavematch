import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import { Interaction } from "../models/Interaction";
import { validate } from "../middleware/validate";
import { authenticate, optionalAuth, AuthRequest } from "../middleware/auth";

export const eventRouter = Router();

const eventSchema = z.object({
  trackId: z.string().min(1),
  actionType: z.enum(["like", "skip", "save", "play"]),
  sessionId: z.string().min(1),
  contextMood: z.string().optional().default(""),
});

// POST /api/events — log a user interaction
eventRouter.post("/", authenticate, validate(eventSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { trackId, actionType, sessionId, contextMood } = req.body;

    const interaction = await Interaction.create({
      userId: req.userId,
      trackId,
      actionType,
      sessionId,
      contextMood,
    });

    res.status(201).json({ data: interaction });
  } catch (err) {
    next(err);
  }
});

// GET /api/user/stats — lightweight listening summary
eventRouter.get("/stats", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId;

    const [totalLikes, totalSkips, totalSaves, totalPlays] = await Promise.all([
      Interaction.countDocuments({ userId, actionType: "like" }),
      Interaction.countDocuments({ userId, actionType: "skip" }),
      Interaction.countDocuments({ userId, actionType: "save" }),
      Interaction.countDocuments({ userId, actionType: "play" }),
    ]);

    res.json({
      data: {
        totalLikes,
        totalSkips,
        totalSaves,
        totalPlays,
        totalInteractions: totalLikes + totalSkips + totalSaves + totalPlays,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/events/recent — get recent interactions
eventRouter.get("/recent", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Get recent likes or plays
    const interactions = await Interaction.find({ 
      userId: req.userId,
      actionType: { $in: ["like", "play", "save"] }
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('trackId')
      .lean();

    res.json({ data: interactions });
  } catch (err) {
    next(err);
  }
});
