import { Router } from "express";
import { User } from "./user.model.js";
import { profile, readUserId, requireUser, wrap } from "./auth.js";

const MAX_SCORE = 999_999; // basic sanity cap; see README notes on cheating
const router = Router();

// Returns the signed-in player, or { user: null } so the UI can check without an error
router.get(
  "/me",
  wrap(async (req, res) => {
    const id = readUserId(req);
    const user = id ? await User.findById(id) : null;
    res.json({ user: user ? profile(user) : null });
  })
);

router.post(
  "/scores",
  requireUser,
  wrap(async (req, res) => {
    const { score } = req.body ?? {};
    if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
      return res.status(400).json({ error: "Score must be a whole number between 0 and 999999." });
    }
    // One atomic update; `before` is the document as it was, so we can tell if this is a new best
    const before = await User.findOneAndUpdate(
      { _id: req.userId },
      { $max: { highScore: score }, $inc: { gamesPlayed: 1 }, $set: { lastPlayedAt: new Date() } },
      { new: false }
    );
    if (!before) return res.status(401).json({ error: "Sign in to save your score." });
    res.json({
      highScore: Math.max(before.highScore, score),
      gamesPlayed: before.gamesPlayed + 1,
      isNewHighScore: score > before.highScore,
    });
  })
);

// Public: only username and score are exposed (never email).
router.get(
  "/leaderboard",
  wrap(async (_req, res) => {
    const top = await User.find({ highScore: { $gt: 0 } })
      .sort({ highScore: -1 })
      .limit(10)
      .select("username highScore -_id")
      .lean();
    res.json(top);
  })
);

export default router;
