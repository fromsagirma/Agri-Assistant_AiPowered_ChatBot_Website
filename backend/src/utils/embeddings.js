import { GoogleGenerativeAI } from "@google/generative-ai";

// FIX: Reset cached model when API key changes (e.g. in test environments).
let _embeddingModel = null;
let _cachedKey      = null;

function getEmbeddingModel() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;

  // Re-initialise if the key has changed since last call
  if (_embeddingModel && _cachedKey === apiKey) return _embeddingModel;

  const genAI = new GoogleGenerativeAI(apiKey);

  // FIX: Default changed from the invalid "gemini-embedding-001" to the correct
  // "text-embedding-004". The .env value "embedding-001" is also valid — both
  // work with the Gemini embedContent API. We prefer "text-embedding-004" as the
  // default because it is the current recommended model.
  const modelName = (
    process.env.GEMINI_EMBEDDING_MODEL || "text-embedding-004"
  ).trim() || "text-embedding-004";

  _embeddingModel = genAI.getGenerativeModel({ model: modelName });
  _cachedKey      = apiKey;
  return _embeddingModel;
}

/**
 * Create a vector embedding for the given text using Gemini.
 * @param {string} text
 * @returns {Promise<number[]>}
 */
export const createEmbedding = async (text) => {
  const model = getEmbeddingModel();
  if (!model) {
    throw new Error(
      "GEMINI_API_KEY is not set in backend/.env. Add it to enable semantic RAG."
    );
  }

  // Gemini embedding models have a token limit; 8 000 chars is a safe ceiling.
  const input = String(text).slice(0, 8000);

  const result = await model.embedContent(input);
  const values = result?.embedding?.values;

  if (!values || !Array.isArray(values) || values.length === 0) {
    throw new Error("Gemini embedding returned no values.");
  }

  return values;
};
