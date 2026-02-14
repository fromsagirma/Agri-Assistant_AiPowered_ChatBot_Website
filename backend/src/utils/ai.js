// utils/ai.js — Gemini 2.5 Flash (used if imported elsewhere)
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

const fetchRelevantContext = async (query) => {
  return "Agriculture tips and info about crops, soil, irrigation...";
};

export const generateAnswer = async (userQuestion) => {
  if (!genAI) throw new Error("GEMINI_API_KEY is not set.");
  const context = await fetchRelevantContext(userQuestion);

  const prompt = `
You are an agriculture assistant. Use the following context to answer the question:
Context: ${context}
Question: ${userQuestion}
Answer:
`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(prompt);
  return result?.response?.text() ?? "";
};
