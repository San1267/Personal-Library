import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { prisma } from "@/lib/prisma";

const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiBaseUrl =
  process.env.GEMINI_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta";
const configuredGeminiChatModel = process.env.GEMINI_CHAT_MODEL;
const geminiChatModel =
  !configuredGeminiChatModel || configuredGeminiChatModel === "gemini-2.0-flash"
    ? "gemini-2.5-flash-lite"
    : configuredGeminiChatModel;
const geminiEmbeddingModel =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

async function callGemini(path, body) {
  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY is missing from .env.");
  }

  const response = await fetch(`${geminiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiApiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Gemini API request failed: ${response.status} ${errorText}`,
    );
  }

  return response.json();
}

export async function embedTexts(texts) {
  const embeddings = [];

  for (const text of texts) {
    const data = await callGemini(
      `/models/${geminiEmbeddingModel}:embedContent`,
      {
        model: `models/${geminiEmbeddingModel}`,
        content: {
          parts: [{ text }],
        },
        taskType: "RETRIEVAL_DOCUMENT",
      },
    );

    embeddings.push(data.embedding.values);
  }

  return embeddings;
}

async function generateAnswer(prompt) {
  const data = await callGemini(`/models/${geminiChatModel}:generateContent`, {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 500,
    },
  });

  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

function formatChatHistory(chatHistory) {
  return chatHistory
    .slice(-6)
    .map((message) => {
      const speaker = message.role === "ASSISTANT" ? "Assistant" : "User";
      return `${speaker}: ${message.content}`;
    })
    .join("\n");
}

function buildExtractiveFallback(chunks) {
  const context = chunks
    .slice(0, 3)
    .map((chunk, index) => {
      const title = chunk.metadata?.title || `Source ${index + 1}`;
      const text = chunk.content.trim();
      return `${index + 1}. ${title}: ${text}`;
    })
    .join("\n\n");

  return `Gemini could not generate a full answer because the API quota is exhausted. Here are the most relevant saved passages I found:\n\n${context}`;
}

export async function splitIntoChunks(text) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 900,
    chunkOverlap: 150,
  });

  return splitter.splitText(text);
}

export async function buildChunkRows({ chunks, savedItem }) {
  const vectors = await embedTexts(chunks);

  return chunks.map((content, index) => ({
    savedItemId: savedItem.id,
    content,
    chromaId: `${savedItem.id}-${index}`,
    embedding: vectors[index],
  }));
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let aMagnitude = 0;
  let bMagnitude = 0;

  for (let index = 0; index < a.length; index++) {
    dot += a[index] * b[index];
    aMagnitude += a[index] * a[index];
    bMagnitude += b[index] * b[index];
  }

  if (!aMagnitude || !bMagnitude) {
    return 0;
  }

  return dot / (Math.sqrt(aMagnitude) * Math.sqrt(bMagnitude));
}

export async function searchUserChunks({ question, userId, limit = 5 }) {
  const [questionVector] = await embedTexts([question]);

  const chunks = await prisma.chunk.findMany({
    where: {
      savedItem: { userId },
    },
    include: {
      savedItem: {
        select: {
          id: true,
          title: true,
          url: true,
          type: true,
        },
      },
    },
  });

  return chunks
    .filter((chunk) => Array.isArray(chunk.embedding))
    .map((chunk) => ({
      content: chunk.content,
      score: cosineSimilarity(questionVector, chunk.embedding),
      metadata: {
        savedItemId: chunk.savedItem.id,
        title: chunk.savedItem.title || "Untitled",
        url: chunk.savedItem.url || "",
        type: chunk.savedItem.type,
      },
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function answerWithContext({ question, chunks, chatHistory = [] }) {
  const context = chunks
    .map((chunk, index) => {
      const title = chunk.metadata?.title || `Source ${index + 1}`;
      const type = chunk.metadata?.type || "SAVED_ITEM";
      const url = chunk.metadata?.url ? `\nURL: ${chunk.metadata.url}` : "";

      return `Source ${index + 1}
Title: ${title}
Type: ${type}${url}
Content:
${chunk.content}`;
    })
    .join("\n\n");
  const recentHistory = formatChatHistory(chatHistory);

  const prompt = `You are a local-first bookmark and notes assistant.
Answer using only the saved context below.
Use the recent conversation to understand follow-up questions, pronouns, and what the user is referring to.
If the user asks a broad question, summarize what the saved context suggests.
If the user asks about themselves but the context only describes saved pages or notes, answer with what their saved items suggest about their interests.
Do not say "I do not know" when relevant saved context exists. Instead, explain the useful related information from the sources.
If the context truly has no relevant information, say you do not know from the saved knowledge.

Recent conversation:
${recentHistory || "No previous messages."}

Context:
${context}

Question:
${question}

Answer in a concise, helpful paragraph.`;

  try {
    return await generateAnswer(prompt);
  } catch (error) {
    const message = error.message || "";

    if (
      message.includes("429") ||
      message.includes("RESOURCE_EXHAUSTED") ||
      message.toLowerCase().includes("quota")
    ) {
      return buildExtractiveFallback(chunks);
    }

    throw error;
  }
}

export async function answerAsGeneralChatbot({ message, chatHistory = [] }) {
  const recentHistory = formatChatHistory(chatHistory);
  const prompt = `You are a helpful AI chatbot inside a bookmark and notes app.
Answer normally and conversationally.
Use the recent conversation for continuity.
If the user asks about their saved bookmarks, notes, or sources, say you need relevant saved context and suggest asking about a saved item.

Recent conversation:
${recentHistory || "No previous messages."}

User message:
${message}

Answer:`;

  try {
    return await generateAnswer(prompt);
  } catch (error) {
    const errorMessage = error.message || "";

    if (
      errorMessage.includes("429") ||
      errorMessage.includes("RESOURCE_EXHAUSTED") ||
      errorMessage.toLowerCase().includes("quota")
    ) {
      return "I am hitting the Gemini rate limit right now. Please wait a little and try again.";
    }

    throw error;
  }
}
