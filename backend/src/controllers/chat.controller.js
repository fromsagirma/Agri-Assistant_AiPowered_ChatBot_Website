import KnowledgeChunk from "../models/KnowledgeChunk.js";
import ChatHistory from "../models/ChatHistory.js";
import { createEmbedding } from "../utils/embeddings.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const CHAT_MODEL = "gemini-2.5-flash";
function getGenAI() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  return new GoogleGenerativeAI(key);
}

function cosineSim(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export const chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "No message provided" });

    const allChunks = await KnowledgeChunk.find().lean();
    const withEmbedding = allChunks.filter((c) => c.embedding && c.embedding.length > 0);
    const withoutEmbedding = allChunks.filter((c) => !c.embedding || c.embedding.length === 0);

    let topChunks = [];
    if (withEmbedding.length > 0) {
      let queryEmbedding;
      try {
        queryEmbedding = await createEmbedding(message);
      } catch (embErr) {
        const msg = (embErr?.message || "").toLowerCase();
        const isQuota = embErr?.status === 429 || embErr?.response?.status === 429 || embErr?.message?.includes("429") || msg.includes("quota") || msg.includes("resource exhausted");
        const isNoApiKey = msg.includes("gemini_api_key") || msg.includes("gemini api key") || msg.includes("not set");
        const isEmbedModel404 = embErr?.status === 404 || embErr?.response?.status === 404 || msg.includes("404") || msg.includes("not found") || msg.includes("embedcontent");
        const useKeywordFallback = (isQuota || isNoApiKey || isEmbedModel404) && (withoutEmbedding.length > 0 || withEmbedding.length > 0);
        if (useKeywordFallback) {
          const allForKeyword = withoutEmbedding.length > 0 ? withoutEmbedding : withEmbedding;
          const words = message.toLowerCase().split(/\s+/).filter(Boolean);
          topChunks = allForKeyword
            .map((c) => ({ ...c, score: words.filter((w) => (c.content || "").toLowerCase().includes(w)).length }))
            .filter((c) => c.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((c) => c.content);
          if (topChunks.length === 0) topChunks = allForKeyword.slice(0, 3).map((c) => c.content);
        } else if (!isNoApiKey && !isEmbedModel404) {
          throw embErr;
        }
      }
      if (topChunks.length === 0 && queryEmbedding) {
        const scored = withEmbedding.map((c) => ({ chunk: c, score: cosineSim(queryEmbedding, c.embedding) }));
        scored.sort((a, b) => b.score - a.score);
        topChunks = scored.slice(0, 3).map((c) => c.chunk.content);
      }
    }
    if (topChunks.length === 0 && withoutEmbedding.length > 0) {
      const words = message.toLowerCase().split(/\s+/).filter(Boolean);
      topChunks = withoutEmbedding
        .map((c) => ({ ...c, score: words.filter((w) => c.content.toLowerCase().includes(w)).length }))
        .filter((c) => c.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((c) => c.content);
      if (topChunks.length === 0) topChunks = withoutEmbedding.slice(0, 3).map((c) => c.content);
    }

    let context = topChunks.length > 0 ? topChunks.join("\n\n") : "(No documents in knowledge base yet.)";
    const MAX_CONTEXT_LEN = 2400;
    if (context.length > MAX_CONTEXT_LEN) context = context.slice(0, MAX_CONTEXT_LEN) + "...";

    const prompt = `You are an agriculture expert. Use the context below when relevant. If it doesn't help, say so and give brief agriculture tips.

Context:
${context}

Question: ${message}

Answer:`;

    const genAI = getGenAI();
    if (!genAI) return res.status(503).json({ error: "GEMINI_API_KEY is not set in .env." });
    const model = genAI.getGenerativeModel({
      model: CHAT_MODEL,
      generationConfig: { maxOutputTokens: 1024, temperature: 0.4 },
    });
    let answer = "I couldn't generate a response.";
    try {
      const result = await model.generateContent(prompt);
      try {
        answer = result?.response?.text?.() ?? answer;
      } catch (textErr) {
        if (result?.response?.promptFeedback?.blockReason) {
          answer = "I can't respond to that. Please ask something related to agriculture or your documents.";
        } else {
          throw textErr;
        }
      }
    } catch (genErr) {
      const msg = String(genErr?.message || "");
      if (msg.includes("blocked") || msg.includes("safety") || msg.includes("SAFETY")) {
        answer = "I can't respond to that. Please ask something related to agriculture or your documents.";
      } else {
        throw genErr;
      }
    }

    // Only save history when user is present (e.g. verifyToken sets req.user)
    const userId = req.user?.id;
    if (userId) {
      await ChatHistory.create({
        user: userId,
        question: message,
        answer,
      });
    }

    res.json({ answer });
  } catch (err) {
    console.error(err);
    const isQuota = err?.status === 429 || err?.response?.status === 429 || err?.message?.includes("429") || String(err?.message || "").toLowerCase().includes("quota") || String(err?.message || "").toLowerCase().includes("resource exhausted");
    const error = isQuota
      ? "Gemini API quota exceeded. Check usage: https://ai.google.dev/"
      : (err?.message || "Failed to process chat");
    res.status(500).json({ error });
  }
};

export const getHistory = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "User not identified" });
    const list = await ChatHistory.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch chat history" });
  }
};
