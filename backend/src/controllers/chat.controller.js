import KnowledgeChunk from "../models/KnowledgeChunk.js";
import ChatHistory from "../models/ChatHistory.js";
import { createEmbedding } from "../utils/embeddings.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ─── Cosine similarity helper ────────────────────────────────────────────────
function cosineSim(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot   += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// ─── Shared RAG retrieval (used by both chat and streamChat) ─────────────────
async function retrieveContext(message) {
  console.log("=== RAG PIPELINE START ===");
  console.log("1. Incoming Message:", message);
  const allChunks      = await KnowledgeChunk.find().lean();
  console.log(`2. Total Chunks in DB: ${allChunks.length}`);
  const withEmbedding    = allChunks.filter((c) => c.embedding?.length > 0);
  const withoutEmbedding = allChunks.filter((c) => !c.embedding?.length);

  let topChunks = [];

  // ── Semantic retrieval (embedding-based) ────────────────────────────────
  if (withEmbedding.length > 0) {
    let queryEmbedding;
    try {
      console.log("3. Generating embedding for user message...");
      queryEmbedding = await createEmbedding(message);
      console.log("   ✅ Embedding generated successfully.");
    } catch (embErr) {
      console.error("   ❌ Embedding unavailable; falling back to keyword search. Full error:");
      console.error(embErr);
    }

    if (queryEmbedding) {
      console.log("4. Calculating cosine similarity...");
      const scored = withEmbedding.map((c) => ({
        chunk: c,
        score: cosineSim(queryEmbedding, c.embedding),
      }));
      // Filter by similarity threshold
      const filtered = scored.filter(c => c.score >= 0.72);
      filtered.sort((a, b) => b.score - a.score);
      
      console.log(`   Found ${filtered.length} chunks above 0.72 threshold.`);
      if (filtered.length > 0) {
        console.log("   Top match score:", filtered[0].score);
      }
      
      topChunks = filtered.slice(0, 4).map((c) => `[Source: ${c.chunk.source || "Unknown"}, Page: ${c.chunk.pageNumber || 1}]\n${c.chunk.content}`);
    }
  } else {
    console.log("3. No embedded chunks found in DB. Falling back to keyword search directly.");
  }

  // ── Keyword fallback ─────────────────────────────────────────────────────
  if (topChunks.length === 0) {
    console.log("5. Executing keyword search fallback...");
    const pool  = withoutEmbedding.length > 0 ? withoutEmbedding : withEmbedding;
    const words = message.toLowerCase().split(/\s+/).filter(Boolean);

    topChunks = pool
      .map((c) => ({
        ...c,
        score: words.filter((w) => (c.content || "").toLowerCase().includes(w)).length,
      }))
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((c) => `[Source: ${c.source || "Unknown"}, Page: ${c.pageNumber || 1}]\n${c.content}`);
    
    console.log(`   Found ${topChunks.length} chunks via keyword match.`);
  }

  let context = topChunks.length > 0
    ? topChunks.join("\n\n")
    : "";

  console.log("6. Final Context Length (chars):", context.length);
  return context;
}

// ─── Build the Gemini messages payload ───────────────────────────────────────
function buildMessages(context, message) {
  if (!context) {
    return [
      {
        role: "system",
        content: "You are a strict agricultural AI assistant. You can ONLY answer questions if you have context. Currently, there is no context found.",
      },
      {
        role: "user",
        content: message
      }
    ];
  }

  return [
    {
      role: "system",
      content: `You are a strict agricultural AI assistant. Your ONLY source of information is the context provided below.
If the context does not contain enough information to answer the question accurately, YOU MUST reply with EXACTLY: "I can only answer questions related to the uploaded agricultural documents."
Do not hallucinate answers. If you answer using the context, you MUST include a citation at the end of your answer in the format: (Source: [Source Name], Page [Page Number]). You can combine citations if multiple sources were used.

Context:
${context}`
    },
    {
      role: "user",
      content: message
    }
  ];
}

// ─── POST /api/chat — standard (non-streaming) ───────────────────────────────
export const chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim())
      return res.status(400).json({ error: "No message provided" });

    const context  = await retrieveContext(message.trim());
    if (!context) {
      console.log("=== RAG END: No context found, returning restriction message ===");
      return res.json({ answer: "I can only answer questions related to the uploaded agricultural documents." });
    }
    
    const messages = buildMessages(context, message.trim());
    let answer = "";

    const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!geminiKey) {
      console.error("❌ Chat Route: GEMINI_API_KEY is missing from environment variables.");
      return res.status(503).json({ error: "The AI service is temporarily unavailable. Please try again later." });
    }

    try {
      console.log("7. Initializing Gemini standard completion...");
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
      console.log("8. Executing Gemini generateContent...");
      
      const result = await model.generateContent(prompt);
      answer = result.response.text() || "I couldn't generate a response.";
      console.log("   ✅ Gemini response received successfully.");
    } catch (geminiErr) {
      console.error("❌ Gemini API failed in standard chat. Stack trace:");
      console.error(geminiErr);
      return res.status(503).json({ error: "The AI service is temporarily unavailable. Please try again later." });
    }

    const userId = req.user?.id;
    if (userId && answer) {
      await ChatHistory.create({ user: userId, question: message.trim(), answer });
    }

    return res.json({ answer });
  } catch (err) {
    console.error("❌ chat route error. Stack trace:");
    console.error(err);
    return res.status(500).json({ error: "The AI service is temporarily unavailable. Please try again later." });
  }
};

// ─── POST /api/chat/stream — SSE streaming ───────────────────────────────────
export const streamChat = async (req, res) => {
  try {
    console.log("=== STREAM REQUEST INCOMING ===");
    const { message } = req.body;
    if (!message || !message.trim()) {
      console.warn("❌ Request rejected: empty message.");
      return res.status(400).json({ error: "No message provided" });
    }

    const context  = await retrieveContext(message.trim());
    
    res.setHeader("Content-Type",  "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection",    "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    if (!context) {
      console.log("=== RAG END: No context found, sending restriction message directly ===");
      res.write(`data: ${JSON.stringify({ delta: "I can only answer questions related to the uploaded agricultural documents." })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      return;
    }
    
    const messages = buildMessages(context, message.trim());
    let fullAnswer = "";

    const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!geminiKey) {
      console.error("❌ Stream Route: GEMINI_API_KEY is missing from environment variables.");
      res.write(`data: ${JSON.stringify({ error: "The AI service is temporarily unavailable. Please try again later." })}\n\n`);
      res.end();
      return;
    }

    try {
      console.log("7. Initializing Gemini streaming completion...");
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
      
      console.log("8. Executing Gemini generateContentStream...");
      const resultStream = await model.generateContentStream(prompt);
      
      let chunkCount = 0;
      for await (const chunk of resultStream.stream) {
        chunkCount++;
        const chunkText = chunk.text();
        if (chunkText) {
          fullAnswer += chunkText;
          res.write(`data: ${JSON.stringify({ delta: chunkText })}\n\n`);
        }
      }
      console.log(`   ✅ Stream finished processing ${chunkCount} chunks.`);
    } catch (geminiErr) {
      console.error("❌ Gemini stream API failed. Stack trace:");
      console.error(geminiErr);
      res.write(`data: ${JSON.stringify({ error: "The AI service is temporarily unavailable. Please try again later." })}\n\n`);
      res.end();
      return;
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

    const userId = req.user?.id;
    if (userId && fullAnswer) {
      await ChatHistory.create({
        user:     userId,
        question: message.trim(),
        answer:   fullAnswer,
      }).catch((e) => {
        console.error("❌ History save error. Stack trace:");
        console.error(e);
      });
    }
    console.log("=== STREAM REQUEST COMPLETED SUCCESSFULLY ===");
  } catch (err) {
    console.error("❌ streamChat wrapper error. Stack trace:");
    console.error(err);
    if (!res.headersSent) {
      return res.status(500).json({ error: "The AI service is temporarily unavailable. Please try again later." });
    }
    res.write(`data: ${JSON.stringify({ error: "The AI service is temporarily unavailable. Please try again later." })}\n\n`);
    res.end();
  }
};

// ─── GET /api/chat/history ───────────────────────────────────────────────────
export const getHistory = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "User not identified" });

    const list = await ChatHistory.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.json(list);
  } catch (err) {
    console.error("❌ getHistory error:", err);
    return res.status(500).json({ error: "Failed to fetch chat history" });
  }
};
