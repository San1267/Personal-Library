import { PrismaClient } from "@prisma/client";
import { scrapeWebpage } from "../lib/scrape.js";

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

async function reindexItem(item) {
  if (!item.url) {
    return;
  }

  console.log(`Refreshing ${item.title || item.url}`);
  const scraped = await scrapeWebpage(item.url);
  const chunks = splitText(scraped.rawText);

  await prisma.$transaction(async (transaction) => {
    await transaction.chunk.deleteMany({
      where: { savedItemId: item.id },
    });

    await transaction.savedItem.update({
      where: { id: item.id },
      data: {
        title: item.title || scraped.title,
        rawText: scraped.rawText,
        summary: null,
        imageSummary: scraped.imageSummary || null,
        imageUrls: scraped.imageUrls || [],
      },
    });
  });

  for (let index = 0; index < chunks.length; index++) {
    const embedding = await embedText(chunks[index]);
    await prisma.chunk.create({
      data: {
        savedItemId: item.id,
        content: chunks[index],
        chromaId: `${item.id}-youtube-${Date.now()}-${index}`,
        embedding,
      },
    });
  }

  console.log(`Indexed ${chunks.length} chunk(s).`);
}

async function main() {
  const items = await prisma.savedItem.findMany({
    where: {
      type: "URL",
      OR: [
        { url: { contains: "youtube.com" } },
        { url: { contains: "youtu.be" } },
      ],
    },
    select: {
      id: true,
      title: true,
      url: true,
    },
  });

  for (const item of items) {
    await reindexItem(item);
  }

  console.log(`Refreshed ${items.length} YouTube item(s).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
