import Document from "../models/Document.js";
import * as pdfParse from "pdf-parse";

// Simple embedding using text split (placeholder for LangChain)
export async function similaritySearch(query, limit = 4) {
  const docs = await Document.find();
  return docs.slice(0, limit).map(d => d.fileUrl || d.title);
}

// Extract text from PDF buffer
export async function extractTextFromPDF(buffer) {
  const data = await pdfParse(buffer);
  return data.text;
}
