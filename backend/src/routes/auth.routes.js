import express from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import { signup, signin, me, facebook } from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const googleConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const facebookConfigured = () =>
  Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) ||
  Boolean(process.env.FB_APP_ID && process.env.FB_APP_SECRET);

router.post("/signup", signup);
router.post("/signin", signin);
router.post("/facebook", facebook);
router.get("/me", verifyToken, me);

// Google OAuth (only if credentials are set)
router.get("/google", (req, res, next) => {
  console.log("[Auth] GET /api/auth/google hit");
  if (!googleConfigured()) {
    console.error("[Auth] Google OAuth not configured (missing credentials)");
    return res.status(503).json({ error: "Google sign-in is not configured" });
  }
  next();
}, passport.authenticate("google", { scope: ["profile", "email"] }));

router.get(
  "/google/callback",
  (req, res, next) => {
    console.log("[Auth] GET /api/auth/google/callback hit");
    if (!googleConfigured()) {
      return res.redirect(`${CLIENT_URL}/signin?error=google-not-configured`);
    }
    next();
  },
  (req, res, next) => {
    passport.authenticate("google", { session: false }, (err, user, info) => {
      console.log("[Auth] Passport callback executed");
      if (err) {
        console.error("[Auth] Google Auth Strategy Error:", err);
        return res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
      if (!user) {
        console.warn("[Auth] No user returned from Google Strategy. Info:", info);
        return res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
      try {
        console.log(`[Auth] User authenticated: ${user.email} (ID: ${user._id})`);
        
        if (!process.env.JWT_SECRET) {
          throw new Error("JWT_SECRET is missing");
        }

        const token = jwt.sign(
          { id: user._id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );
        
        const redirectUrl = `${CLIENT_URL}/oauth-success?token=${token}`;
        console.log(`[Auth] Redirecting to: ${redirectUrl.split('?')[0]} (token length: ${token.length})`);
        res.redirect(redirectUrl);
      } catch (e) {
        console.error("[Auth] Error during JWT signing or redirect:", e.message);
        res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
    })(req, res, next);
  }
);

// Facebook OAuth (redirect flow – works with npm run dev on http)
router.get("/facebook", (req, res, next) => {
  if (!facebookConfigured()) {
    return res.redirect(`${CLIENT_URL}/signin?error=facebook-not-configured`);
  }
  next();
}, passport.authenticate("facebook", { scope: ["email", "public_profile"] }));
router.get(
  "/facebook/callback",
  (req, res, next) => {
    if (!facebookConfigured()) {
      return res.redirect(`${CLIENT_URL}/signin?error=facebook-not-configured`);
    }
    next();
  },
  (req, res, next) => {
    passport.authenticate("facebook", { session: false }, (err, user) => {
      if (err) {
        return res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
      if (!user) {
        return res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
      try {
        const token = jwt.sign(
          { id: user._id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );
        res.redirect(`${CLIENT_URL}/oauth-success?token=${token}`);
      } catch (e) {
        res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
      }
    })(req, res, next);
  }
);

// Catch OAuth and other auth errors so the app never crashes
router.use((err, req, res, next) => {
  if (req.originalUrl?.includes("google") || req.originalUrl?.includes("facebook")) {
    return res.redirect(`${CLIENT_URL}/signin?error=signin-failed`);
  }
  if (!res.headersSent) {
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
  next(err);
});

export default router;
