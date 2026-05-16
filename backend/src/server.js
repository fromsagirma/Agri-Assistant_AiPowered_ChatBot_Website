import "./loadEnv.js"; // must be first: loads backend/.env into process.env
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import passport from "passport";

import "./config/passport.js";
import authRoutes  from "./routes/auth.routes.js";
import chatRoutes  from "./routes/chat.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { seedAdmin } from "./utils/seedAdmin.js";

const app = express();

app.use(cors({
  origin:      process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());
app.use(passport.initialize());

const maskedUri = (process.env.MONGO_URI || "").replace(/:([^@]+)@/, ":****@");
console.log(`[Server] Connecting to MongoDB: ${maskedUri}`);

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB connected");
    await seedAdmin();
  })
  .catch((err) => console.error("❌ Mongo error:", err));

app.get("/", (_req, res) => res.send("🚀 Agro-AI Backend is running!"));

app.use("/api/auth",  authRoutes);
app.use("/api/chat",  chatRoutes);
app.use("/api/admin", adminRoutes);

// Global error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error("Unhandled error:", err?.message || err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

const PORT       = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.listen(PORT, () => {
  const hasGemini    = !!(process.env.GEMINI_API_KEY || "").trim();

  console.log("");
  console.log("  Agro-AI stack — backend ready");
  console.log("  ─────────────────────────────────────────────");
  console.log(`  ✅ Backend API:        http://localhost:${PORT}`);
  console.log(`  ✅ Frontend:           ${CLIENT_URL}`);
  console.log(`  ${hasGemini    ? "✅" : "❌"} GEMINI_API_KEY:     ${hasGemini    ? "set  (Gemini chat + embeddings)"  : "MISSING — add to backend/.env"}`);
  console.log("  ─────────────────────────────────────────────");
  console.log("  Auth Routes:");
  console.log(`   - GET  /api/auth/google`);
  console.log(`   - GET  /api/auth/google/callback`);
  console.log("  ─────────────────────────────────────────────");
  console.log("  Run \"npm run dev\" in Agro-Assistant to start the frontend.");
  console.log("");
});

