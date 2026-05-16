// Relies on loadEnv.js (imported first in server.js) to load backend/.env
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";
import User from "../models/User.js";

const clientID     = (process.env.GOOGLE_CLIENT_ID     || "").trim();
const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const BACKEND_URL  = (
  process.env.BACKEND_URL ||
  process.env.CLIENT_URL?.replace(/5173/, "5000") ||
  "http://localhost:5000"
).replace(/\/$/, "");

const fbAppId     = (process.env.FACEBOOK_APP_ID  || process.env.FB_APP_ID     || "").trim();
const fbAppSecret = (process.env.FACEBOOK_APP_SECRET || process.env.FB_APP_SECRET || "").trim();

// ─── Google OAuth ─────────────────────────────────────────────────────────────
if (clientID && clientSecret) {
  const googleCallback = process.env.GOOGLE_CALLBACK_URL || `${BACKEND_URL}/api/auth/google/callback`;
  console.log(`[Passport] Initializing Google Strategy with callback: ${googleCallback}`);

  passport.use(
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL: googleCallback,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log(`[Passport] Google Auth success for: ${profile.emails?.[0]?.value || profile.id}`);
          const email = profile.emails?.[0]?.value || `${profile.id}@google.user`;

          let user = await User.findOne({ googleId: profile.id });
          if (user) return done(null, user);

          user = await User.findOne({ email });
          if (user) {
            user.googleId = profile.id;
            if (profile.displayName) user.name = profile.displayName;
            await user.save();
            return done(null, user);
          }

          user = await User.create({
            googleId: profile.id,
            name:     profile.displayName || "",
            email,
          });
          return done(null, user);
        } catch (err) {
          return done(err, false);
        }
      }
    )
  );
} else {
  console.warn(
    "⚠️  Google OAuth skipped: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env."
  );
}

// ─── Facebook OAuth ───────────────────────────────────────────────────────────
if (fbAppId && fbAppSecret) {
  passport.use(
    new FacebookStrategy(
      {
        clientID:     fbAppId,
        clientSecret: fbAppSecret,
        callbackURL:  `${BACKEND_URL}/api/auth/facebook/callback`,
        profileFields: ["id", "displayName", "emails"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value || `${profile.id}@facebook.user`;

          let user = await User.findOne({ facebookId: profile.id });
          if (user) return done(null, user);

          user = await User.findOne({ email });
          if (user) {
            user.facebookId = profile.id;
            if (profile.displayName) user.name = profile.displayName;
            await user.save();
            return done(null, user);
          }

          user = await User.create({
            facebookId: profile.id,
            name:       profile.displayName || "",
            email,
          });
          return done(null, user);
        } catch (err) {
          return done(err, false);
        }
      }
    )
  );
} else {
  console.warn(
    "⚠️  Facebook OAuth skipped: add FACEBOOK_APP_ID and FACEBOOK_APP_SECRET to backend/.env."
  );
}

// ─── Session serialisation ────────────────────────────────────────────────────
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// FIX: Replaced deprecated callback-based User.findById(id, callback) with
// promise-based approach. Mongoose 6+ dropped support for the callback overload,
// causing "User.findById is not a function" or silent failures in OAuth flows.
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
