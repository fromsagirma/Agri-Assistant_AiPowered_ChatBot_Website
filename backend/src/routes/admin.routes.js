import express from "express";
import multer from "multer";
import fs from "fs";
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { extractTextFromFile } from "../utils/extractText.js";
import { createEmbedding } from "../utils/embeddings.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// Upload document
router.post("/upload", verifyToken, upload.single("file"), async (req, res) => {
  try {
    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const filePath = req.file.path;
    const originalName = req.file.originalname || "document";

    const text = await extractTextFromFile(filePath, originalName);
    if (!text || text.length < 1) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ message: "No text could be extracted from the file. Try a PDF or plain text file." });
    }

    // Simple chunking (avoid empty chunks)
    const chunks = text.match(/(.|[\r\n]){1,800}/g) || [text];
    const nonEmpty = chunks.filter((c) => c && c.trim().length > 0);
    if (nonEmpty.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ message: "No text content to index." });
    }

    let skipEmbeddings = false;
    for (const chunk of nonEmpty) {
      const content = chunk.trim();
      if (!content) continue;
      let embedding = [];
      if (!skipEmbeddings) {
        try {
          embedding = await createEmbedding(content);
        } catch (embErr) {
          const isQuota = embErr?.status === 429 || embErr?.response?.status === 429 || embErr?.message?.includes("429") || embErr?.message?.toLowerCase().includes("quota") || embErr?.message?.toLowerCase().includes("resource exhausted");
          const isNoApiKey = embErr?.message?.includes("GEMINI_API_KEY is not set");
          if (isQuota || isNoApiKey) {
            skipEmbeddings = true;
            if (isNoApiKey) console.warn("GEMINI_API_KEY not set; storing chunks without embeddings. Add it to .env for semantic RAG.");
            else console.warn("Gemini quota exceeded; storing all chunks without embeddings.");
          } else {
            throw embErr;
          }
        }
      }
      await KnowledgeChunk.create({
        source: originalName,
        content,
        embedding,
      });
    }

    fs.unlinkSync(filePath);
    let msg = "Document processed and added to knowledge base.";
    if (skipEmbeddings) {
      msg = process.env.GEMINI_API_KEY
        ? "Document added (text only — Gemini quota exceeded). Chat will use text search. Check usage: https://ai.google.dev/"
        : "Document added (text only). Add GEMINI_API_KEY to .env for semantic RAG; until then chat uses keyword search on your PDFs.";
    }
    res.json({ message: msg });
  } catch (err) {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    console.error("Upload error:", err);
    const isQuota = err?.status === 429 || err?.response?.status === 429 || err?.message?.includes("429") || err?.message?.toLowerCase().includes("quota") || err?.message?.toLowerCase().includes("resource exhausted");
    const message = isQuota
      ? "Gemini quota exceeded. Check usage: https://ai.google.dev/"
      : (err.message || "Failed to process document");
    res.status(500).json({ message });
  }
});

// List knowledge base (chunks)
router.get("/kb", verifyToken, async (req, res) => {
  try {
    const docs = await KnowledgeChunk.find().sort({ createdAt: -1 }).limit(50);
    res.json(docs);
  } catch (err) {
    console.error("GET /admin/kb error:", err);
    res.status(500).json({ message: "Failed to fetch knowledge base" });
  }
});

// List uploaded files (unique sources for admin UI)
router.get("/files", verifyToken, async (req, res) => {
  try {
    const sources = await KnowledgeChunk.aggregate([
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const files = sources.map((s) => ({ name: s._id || "Unknown", chunks: s.count }));
    return res.json(files);
  } catch (err) {
    console.error("GET /admin/files error:", err);
    return res.json([]);
  }
});

export default router;
