import Document from "../models/Document.js";
import multer from "multer";
import { extractTextFromPDF } from "../services/embeddingservice.js";

// Multer setup
const storage = multer.memoryStorage();
export const upload = multer({ storage });

// Upload single PDF
export const uploadPDF = async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const text = await extractTextFromPDF(file.buffer);

    const doc = await Document.create({
      title: file.originalname,
      fileUrl: `/uploads/${file.originalname}`,
      text,
    });

    res.json({ message: "PDF uploaded successfully", doc });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: "Failed to upload PDF" });
  }
};

// List uploaded files
export const getFiles = async (req, res) => {
  try {
    const docs = await Document.find();
    res.json(docs);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch files" });
  }
};
