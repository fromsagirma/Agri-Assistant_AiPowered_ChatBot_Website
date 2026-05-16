import mongoose from "mongoose";

const KnowledgeChunkSchema = new mongoose.Schema({
  source: { type: String, default: "" }, // original filename
  pageNumber: { type: Number, default: 1 },
  content: { type: String, required: true },
  embedding: { type: [Number], default: [] }, // empty when Gemini quota/API fails; chat uses text fallback
}, { timestamps: true });

export default mongoose.model("KnowledgeChunk", KnowledgeChunkSchema);
