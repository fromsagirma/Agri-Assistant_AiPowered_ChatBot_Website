import "./loadEnv.js"; // must be first: loads backend/.env into process.env
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import passport from "passport";

import "./config/passport.js";
import authRoutes from "./routes/auth.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json()); // ❗ REQUIRED or req.body will be undefined
app.use(passport.initialize());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ Mongo error:", err));

app.get("/", (req, res) => {
  res.send("🚀 Agro-AI Backend is running!");
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/admin", adminRoutes);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.listen(PORT, () => {
  const hasGemini = !!(process.env.GEMINI_API_KEY || "").trim();
  console.log("");
  console.log("  Agro-AI stack (backend + frontend integrated)");
  console.log("  ─────────────────────────────────────────────");
  console.log(`  ✅ Backend API:     http://localhost:${PORT}`);
  console.log(`  ✅ Frontend (Agro-Assistant): ${CLIENT_URL}`);
  console.log(`  ${hasGemini ? "✅" : "⚠️"} GEMINI_API_KEY: ${hasGemini ? "set (RAG + chat)" : "not set — add to backend/.env for chat & document RAG"}`);
  console.log("  ─────────────────────────────────────────────");
  console.log("  Open the app: run \"npm run dev\" in Agro-Assistant, then open the Frontend URL above.");
  console.log("  Or from project root run \"npm run dev\" to start both.");
  console.log("");
});
