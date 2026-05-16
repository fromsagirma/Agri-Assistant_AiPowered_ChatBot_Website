import express from "express";
import multer from "multer";
import fs from "fs";
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { extractTextFromFile } from "../utils/extractText.js";
import { createEmbedding } from "../utils/embeddings.js";
// FIX: Admin write routes now require BOTH verifyToken + requireAdmin.
// Previously only verifyToken was used, letting any logged-in user upload/delete docs.
import { verifyToken, requireAdmin } from "../middleware/auth.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// ─── POST /api/admin/upload ───────────────────────────────────────────────────
// FIX: Added requireAdmin so only users with role="admin" can add documents.
router.post(
  "/upload",
  verifyToken,
  requireAdmin,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file?.path) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const filePath    = req.file.path;
      const originalName = req.file.originalname || "document";

      // Extract text (PDF or plain text)
      const pages = await extractTextFromFile(filePath, originalName);
      if (!pages || pages.length < 1) {
        fs.unlinkSync(filePath);
        return res.status(400).json({
          message: "No text could be extracted from the file. Try a PDF or plain text file.",
        });
      }

      let skipEmbeddings = false;
      let totalChunksIndexed = 0;

      for (const pageObj of pages) {
        const rawChunks = chunkText(pageObj.text, 800);
        const nonEmpty  = rawChunks.filter((c) => c.trim().length > 0);

        for (const chunk of nonEmpty) {
          const content = chunk.trim();
          if (!content) continue;

          let embedding = [];
          if (!skipEmbeddings) {
            try {
              embedding = await createEmbedding(content);
            } catch (embErr) {
              const msg = embErr?.message?.toLowerCase() || "";
              const isQuota =
                embErr?.status === 429 ||
                msg.includes("quota") ||
                msg.includes("resource exhausted");
              const isNoKey = msg.includes("gemini_api_key is not set");
              const isInvalidKey = msg.includes("api key not valid") || msg.includes("invalid api key");

              skipEmbeddings = true;
              console.warn(
                "⚠️ Embedding generation failed. Document chunks will be stored without embeddings (keyword fallback). Error:",
                embErr?.message || embErr
              );
            }
          }

          await KnowledgeChunk.create({ 
            source: originalName, 
            pageNumber: pageObj.page, 
            content, 
            embedding 
          });
          totalChunksIndexed++;
        }
      }

      fs.unlinkSync(filePath);

      if (totalChunksIndexed === 0) {
        return res.status(400).json({ message: "No text content to index." });
      }

      const msg = skipEmbeddings
        ? process.env.GEMINI_API_KEY
          ? "Document added (text only — Gemini quota exceeded). Chat will use keyword search."
          : "Document added (text only). Add GEMINI_API_KEY to backend/.env for semantic RAG."
        : `Document processed — ${totalChunksIndexed} chunk(s) indexed.`;

      return res.json({ message: msg });
    } catch (err) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (_) {}
      }
      console.error("❌ Upload error:", err);
      const isQuota =
        err?.status === 429 || err?.message?.toLowerCase().includes("quota");
      return res.status(500).json({
        message: isQuota
          ? "Gemini quota exceeded. Check https://ai.google.dev/"
          : err.message || "Failed to process document",
      });
    }
  }
);

// ─── GET /api/admin/kb — list knowledge chunks ────────────────────────────────
// FIX: requireAdmin added — only admins should read raw chunk content.
router.get("/kb", verifyToken, requireAdmin, async (req, res) => {
  try {
    const docs = await KnowledgeChunk.find().sort({ createdAt: -1 }).limit(50);
    return res.json(docs);
  } catch (err) {
    console.error("GET /admin/kb error:", err);
    return res.status(500).json({ message: "Failed to fetch knowledge base" });
  }
});

// ─── GET /api/admin/files — unique file sources ───────────────────────────────
// FIX: requireAdmin added.
router.get("/files", verifyToken, requireAdmin, async (req, res) => {
  try {
    const sources = await KnowledgeChunk.aggregate([
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort:  { _id: 1 } },
    ]);
    return res.json(sources.map((s) => ({ name: s._id || "Unknown", chunks: s.count })));
  } catch (err) {
    console.error("GET /admin/files error:", err);
    return res.json([]);
  }
});

// ─── DELETE /api/admin/files?name=<filename> ──────────────────────────────────
// FIX: requireAdmin added.
router.delete("/files", verifyToken, requireAdmin, async (req, res) => {
  try {
    const name = req.query?.name;
    if (!name || typeof name !== "string") {
      return res.status(400).json({ message: "File name is required." });
    }
    const result = await KnowledgeChunk.deleteMany({ source: name });
    return res.json({ message: "File removed from knowledge base.", deleted: result.deletedCount });
  } catch (err) {
    console.error("DELETE /admin/files error:", err);
    return res.status(500).json({ message: "Failed to delete file." });
  }
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * FIX: Improved chunking strategy — splits text preferring paragraph/sentence
 * boundaries so chunks are semantically coherent rather than cutting mid-sentence.
 * @param {string} text
 * @param {number} maxChars
 * @returns {string[]}
 */
function chunkText(text, maxChars = 800) {
  // Normalise line endings
  const normalised = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const paragraphs = normalised.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  const chunks = [];
  let current  = "";

  for (const para of paragraphs) {
    if ((current + "\n\n" + para).length <= maxChars) {
      current = current ? current + "\n\n" + para : para;
    } else {
      if (current) chunks.push(current);
      // Para itself longer than maxChars → split by sentence
      if (para.length > maxChars) {
        const sentences = para.match(/[^.!?]+[.!?]+/g) || [para];
        let sentChunk = "";
        for (const s of sentences) {
          if ((sentChunk + " " + s).length <= maxChars) {
            sentChunk = sentChunk ? sentChunk + " " + s : s;
          } else {
            if (sentChunk) chunks.push(sentChunk.trim());
            sentChunk = s;
          }
        }
        current = sentChunk;
      } else {
        current = para;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export default router;
