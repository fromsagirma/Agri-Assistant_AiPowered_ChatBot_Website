import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  title: String,
  fileUrl: String,
  text: String,
  embeddings: Array,
}, { timestamps: true });

export default mongoose.model("Document", documentSchema);
