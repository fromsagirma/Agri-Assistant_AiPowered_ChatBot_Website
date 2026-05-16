import express from "express";
import { chat, streamChat, getHistory } from "../controllers/chat.controller.js";
import { verifyToken, optionalToken } from "../middleware/auth.js";

const router = express.Router();

// FIX: POST /api/chat — requires auth so history can be saved.
// optionalToken is applied first so guest users still get a response (no 401).
router.post("/", optionalToken, chat);

// FIX: Added SSE streaming route. Also uses optionalToken — authenticated users
// get history saved; guests just receive the streamed answer.
router.post("/stream", optionalToken, streamChat);

// History requires a real authenticated user.
router.get("/history", verifyToken, getHistory);

export default router;
