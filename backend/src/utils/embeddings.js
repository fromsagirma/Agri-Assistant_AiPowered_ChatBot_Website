import { GoogleGenerativeAI } from "@google/generative-ai";

let _embeddingModel = null;
function getEmbeddingModel() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  if (_embeddingModel) return _embeddingModel;
  const genAI = new GoogleGenerativeAI(apiKey);
  // Use gemini-embedding-001 (full name for Google AI API v1beta)
  const modelName = (process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001").trim() || "gemini-embedding-001";
  _embeddingModel = genAI.getGenerativeModel({ model: modelName });
  return _embeddingModel;
}

export const createEmbedding = async (text) => {
  const embeddingModel = getEmbeddingModel();
  if (!embeddingModel) {
    throw new Error("GEMINI_API_KEY is not set in .env. Add it to use document upload and RAG.");
  }
  const input = text.slice(0, 8000);
  const result = await embeddingModel.embedContent(input);
  const values = result?.embedding?.values;
  if (!values || !Array.isArray(values)) {
    throw new Error("Gemini embedding returned no values.");
  }
  return values;
};
