import express from "express";
import { chat, getHistory } from "../controllers/chat.controller.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();
router.post("/", verifyToken, chat);
router.get("/history", verifyToken, getHistory);
export default router;
