import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "./user.model.js";

const COOKIE = "dino_token";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
// Compared against when the email is unknown, so response time doesn't reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the page can't read the token
  sameSite: "lax",
  secure: process.env.COOKIE_SECURE === "true",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export const profile = (u) => ({
  username: u.username,
  email: u.email,
  highScore: u.highScore,
  gamesPlayed: u.gamesPlayed,
});

export function readUserId(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }).sub;
  } catch {
    return null;
  }
}

export function requireUser(req, res, next) {
  const id = readUserId(req);
  if (!id) return res.status(401).json({ error: "Sign in to save your score." });
  req.userId = id;
  next();
}

function startSession(res, user) {
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(user._id), expiresIn: "7d" });
  res.cookie(COOKIE, token, cookieOptions());
}

const router = Router();

router.post(
  "/register",
  wrap(async (req, res) => {
    const { username, email, password } = req.body ?? {};
    if (typeof username !== "string" || !USERNAME_RE.test(username)) {
      return res.status(400).json({ error: "Username must be 3-20 letters, numbers or underscores." });
    }
    if (typeof email !== "string" || email.length > 254 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: "Password must be 8 to 72 characters." });
    }
    try {
      const user = await User.create({
        username,
        email,
        passwordHash: await bcrypt.hash(password, 12),
      });
      startSession(res, user);
      res.status(201).json(profile(user));
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: "That username or email is already taken." });
      throw err;
    }
  })
);

router.post(
  "/login",
  wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Enter your email and password." });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ error: "Incorrect email or password." });
    startSession(res, user);
    res.json(profile(user));
  })
);

router.post("/logout", (_req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE, opts);
  res.json({ ok: true });
});

export default router;
