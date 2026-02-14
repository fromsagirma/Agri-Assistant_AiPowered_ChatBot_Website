import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";

// ✅ Corrected paths for your structure
import KnowledgeChunk from "./src/models/KnowledgeChunk.js";
import { createEmbedding } from "./src/utils/embeddings.js";

const knowledgeBase = [
  "Tomatoes grow best in warm weather with plenty of sunlight.",
  "Wheat requires well-drained soil and moderate rainfall to thrive.",
  "Corn is sensitive to frost and should be planted after the last frost date.",
  "Fertilizing crops properly improves yield and soil health.",
  "Crop rotation helps prevent soil depletion and pest buildup.",
  "Irrigation is necessary in areas with low rainfall to ensure steady crop growth.",
];

async function populateKnowledge() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");
    await KnowledgeChunk.deleteMany({});
    for (const content of knowledgeBase) {
      let embedding;
      try { embedding = await createEmbedding(content); }
      catch { embedding = Array(1536).fill(0); }
      await new KnowledgeChunk({ content, embedding }).save();
      console.log(`Saved: "${content}"`);
    }
    console.log("🎉 Knowledge populated");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

populateKnowledge();
