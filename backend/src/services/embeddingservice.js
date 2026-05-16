// FIX: Completely rewrote embeddingservice.js.
// Old version: used broken ESM import of pdf-parse, returned Document URL strings
// (not content), had no real similarity logic — useless for RAG.
// New version: proper cosine-similarity search over KnowledgeChunk embeddings,
// with keyword fallback when embeddings are unavailable.
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { createEmbedding } from "../utils/embeddings.js";

/**
 * Cosine similarity between two equal-length vectors.
 */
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

/**
 * Return the top-k most relevant knowledge chunks for a given query.
 * Uses semantic (embedding) search when embeddings exist, falls back to
 * keyword matching when they don't.
 *
 * @param {string} query
 * @param {number} [limit=4]
 * @returns {Promise<string[]>}  Array of chunk content strings
 */
export async function similaritySearch(query, limit = 4, threshold = 0.72) {
  const allChunks        = await KnowledgeChunk.find().lean();
  const withEmbedding    = allChunks.filter((c) => c.embedding?.length > 0);
  const withoutEmbedding = allChunks.filter((c) => !c.embedding?.length);

  // ── Semantic retrieval ──────────────────────────────────────────────────────
  if (withEmbedding.length > 0) {
    try {
      const queryVec = await createEmbedding(query);
      const scored   = withEmbedding.map((c) => ({
        content: c.content,
        source: c.source || "Unknown",
        pageNumber: c.pageNumber || 1,
        score:   cosineSim(queryVec, c.embedding),
      }));
      
      const filtered = scored.filter(c => c.score >= threshold);
      filtered.sort((a, b) => b.score - a.score);
      return filtered.slice(0, limit);
    } catch (err) {
      console.warn("similaritySearch: embedding failed, using keyword fallback:", err.message);
    }
  }

  // ── Keyword fallback ────────────────────────────────────────────────────────
  const pool  = withoutEmbedding.length > 0 ? withoutEmbedding : withEmbedding;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  const scored = pool
    .map((c) => ({
      content: c.content,
      source: c.source || "Unknown",
      pageNumber: c.pageNumber || 1,
      score:   words.filter((w) => (c.content || "").toLowerCase().includes(w)).length,
    }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}
