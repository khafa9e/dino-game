import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // never returned unless asked for
    highScore: { type: Number, default: 0, min: 0, index: -1 },
    gamesPlayed: { type: Number, default: 0 },
    lastPlayedAt: Date,
  },
  { timestamps: true }
);

// Case-insensitive unique usernames ("Rex" and "rex" collide)
userSchema.index({ username: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export const User = mongoose.model("User", userSchema);
