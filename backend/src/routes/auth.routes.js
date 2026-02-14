import express from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import { signup, signin, me } from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const googleConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

router.post("/signup", signup);
router.post("/signin", signin);
router.get("/me", verifyToken, me);

// Google OAuth (only if credentials are set)
router.get("/google", (req, res, next) => {
  if (!googleConfigured()) {
    return res.status(503).json({ error: "Google sign-in is not configured" });
  }
  next();
}, passport.authenticate("google", { scope: ["profile", "email"] }));
router.get(
  "/google/callback",
  (req, res, next) => {
    if (!googleConfigured()) {
      return res.redirect(`${CLIENT_URL}/signin?error=google-not-configured`);
    }
    next();
  },
  passport.authenticate("google", { session: false }),
  (req, res) => {
    const token = jwt.sign(
      { id: req.user._id, role: req.user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    res.redirect(`${CLIENT_URL}/oauth-success?token=${token}`);
  }
);

export default router;
