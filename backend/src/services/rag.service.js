import { similaritySearch } from "./embeddingservice.js";

const GREETINGS = [
  "hi",
  "hello",
  "hey",
  "good morning",
  "good afternoon",
  "good evening",
  "how are you",
  "yo",
];

const greetingResponses = [
  "Hi, I’m Agro-AI 🌱 Your agricultural assistant. How can I help you today?",
  "Hello! I’m Agro-AI. How can I assist you with agricultural information today?",
  "Hey there! I’m Agro-AI, ready to help with agricultural questions based on the uploaded documents.",
];

const unrelatedResponses = [
  "Sorry, I can only answer questions related to the uploaded agricultural documents.",
  "I’m designed to assist only with agricultural information from the uploaded documents.",
  "Please ask a question related to the agricultural knowledge base.",
];

function isGreeting(text) {
  const normalized = text.toLowerCase().trim();
  return GREETINGS.some(greeting => normalized === greeting);
}

function randomResponse(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function askRag(question) {
  try {
    const cleanedQuestion = question?.trim();

    // =========================
    // 1. HANDLE GREETINGS FIRST
    // =========================
    if (isGreeting(cleanedQuestion)) {
      return randomResponse(greetingResponses);
    }

    // =========================
    // 2. SEARCH VECTOR DATABASE
    // =========================
    const chunks = await similaritySearch(cleanedQuestion, 4, 0.72);

    // =========================
    // 3. STRICT RAG GUARDRAIL
    // =========================
    if (!chunks || chunks.length === 0) {
      return randomResponse(unrelatedResponses);
    }

    // =========================
    // 4. BUILD CONTEXT
    // =========================
    const context = chunks
      .map(
        (c) =>
          `[Source: ${c.source}, Page: ${c.pageNumber}]\n${c.content}`
      )
      .join("\n\n");

    // =========================
    // 5. SYSTEM MESSAGE
    // =========================
    const systemMessage = `
You are Agro-AI, a friendly and professional agricultural AI assistant.

IMPORTANT RULES:
- ONLY answer using the provided agricultural context.
- NEVER hallucinate information.
- NEVER answer unrelated general knowledge questions.
- If context is insufficient, politely say:
"Sorry, I can only answer questions related to the uploaded agricultural documents."

RESPONSE STYLE:
- Friendly
- Natural
- Clear
- Helpful
- Human-like
- Concise

When answering:
- Stay grounded strictly in the provided context
- Make answers easy to understand
- Include citations at the end

Citation format:
(Source: [Source Name], Page [Page Number])

CONTEXT:
${context}
`;

    // =========================
    // 6. CHECK GEMINI KEY
    // =========================
    const geminiKey = (process.env.GEMINI_API_KEY || "").trim();

    if (!geminiKey) {
      console.error("❌ GEMINI_API_KEY missing");
      return "The AI service is temporarily unavailable.";
    }

    // =========================
    // 7. GEMINI GENERATION
    // =========================
    const { GoogleGenerativeAI } = await import("@google/generative-ai");

    const genAI = new GoogleGenerativeAI(geminiKey);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const prompt = `
SYSTEM:
${systemMessage}

USER QUESTION:
${cleanedQuestion}
`;

    const result = await model.generateContent(prompt);

    const answer = result?.response?.text()?.trim();

    // =========================
    // 8. EMPTY RESPONSE GUARD
    // =========================
    if (!answer) {
      return "Sorry, I couldn't generate a proper response.";
    }

    return answer;
  } catch (error) {
    console.error("❌ RAG ERROR:", error);

    return "The AI service is temporarily unavailable. Please try again later.";
  }
}