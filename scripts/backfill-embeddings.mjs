import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiBaseUrl =
  process.env.GEMINI_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta";
const geminiEmbeddingModel =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

function splitText(text, chunkSize = 900, overlap = 150) {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;

  while (start < cleanText.length) {
    const end = Math.min(start + chunkSize, cleanText.length);
    chunks.push(cleanText.slice(start, end));
    if (end === cleanText.length) {
      break;
    }
    start = end - overlap;
  }

  return chunks;
}

async function embedText(text) {
  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY is missing from .env.");
  }

  const response = await fetch(
    `${geminiBaseUrl}/models/${geminiEmbeddingModel}:embedContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify({
        model: `models/${geminiEmbeddingModel}`,
        content: {
          parts: [{ text }],
        },
        taskType: "RETRIEVAL_DOCUMENT",
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini embedding failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.embedding.values;
}

async function main() {
  const items = await prisma.savedItem.findMany({
    where: {
      rawText: { not: "" },
      chunks: { none: {} },
    },
    select: {
      id: true,
      title: true,
      rawText: true,
    },
  });

  for (const item of items) {
    const chunks = splitText(item.rawText);
    console.log(`Indexing ${item.title || item.id}: ${chunks.length} chunks`);

    for (let index = 0; index < chunks.length; index++) {
      const embedding = await embedText(chunks[index]);
      await prisma.chunk.create({
        data: {
          savedItemId: item.id,
          content: chunks[index],
          chromaId: `${item.id}-${index}`,
          embedding,
        },
      });
    }
  }

  console.log(`Backfilled ${items.length} saved item(s).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
