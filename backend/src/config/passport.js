import "dotenv/config";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

const clientID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

// Only register Google OAuth if credentials are set (so server can start without them)
if (clientID.length > 0 && clientSecret.length > 0) {
  passport.use(
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL: "/api/auth/google/callback",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });
          if (!user) {
            user = await User.create({
              googleId: profile.id,
              name: profile.displayName || "",
              email: profile.emails?.[0]?.value || `${profile.id}@google.user`,
            });
          }
          done(null, user);
        } catch (err) {
          done(err, false);
        }
      }
    )
  );
} else {
  console.warn("⚠️ Google OAuth skipped: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable.");
}

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  User.findById(id, (err, user) => done(err, user));
});
