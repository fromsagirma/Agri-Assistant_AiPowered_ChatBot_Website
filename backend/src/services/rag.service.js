import { GoogleGenerativeAI } from "@google/generative-ai";
import { similaritySearch } from "./embeddingservice.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function askRag(question) {
  const docs = await similaritySearch(question, 4);
  const context = docs.join("\n\n");

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `
You are an agriculture assistant.
Use the context below to answer.

Context:
${context}

Question:
${question}
`;

  const result = await model.generateContent(prompt);
  return result?.response?.text?.() ?? "I couldn't generate a response.";
}
