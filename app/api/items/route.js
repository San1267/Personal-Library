import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { itemSchema } from "@/lib/validators";
import { scrapeWebpage } from "@/lib/scrape";
import { buildChunkRows, splitIntoChunks } from "@/lib/rag";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const items = await prisma.savedItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      title: true,
      url: true,
      rawText: true,
      summary: true,
      category: true,
      imageSummary: true,
      imageUrls: true,
      createdAt: true,
    },
  });

  return Response.json({ items });
}

export async function POST(request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = itemSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid item data." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    let itemTitle = "";
    let rawText = "";
    let summary = null;
    let url = null;
    let imageSummary = null;
    let imageUrls = [];
    const category = data.category?.trim() || "General";

    if (data.type === "URL") {
      url = data.url;
      try {
        const scraped = await scrapeWebpage(data.url);
        itemTitle = data.title || scraped.title;
        rawText = scraped.rawText;
        imageSummary = scraped.imageSummary || null;
        imageUrls = scraped.imageUrls || [];
      } catch (error) {
        itemTitle = data.title || data.url;
        rawText = "";
        summary = `Scrape failed: ${error.message}`;
      }
    }

    if (data.type === "TEXT") {
      itemTitle = data.title;
      rawText = data.text;
    }

    const savedItem = await prisma.savedItem.create({
      data: {
        type: data.type,
        category,
        title: itemTitle,
        url,
        rawText,
        summary,
        imageSummary,
        imageUrls,
        userId: session.user.id,
      },
    });

    try {
      if (!rawText.trim()) {
        return Response.json(
          {
            success: true,
            indexed: false,
            warning: "Saved to the database, but there was no text to index.",
            item: savedItem,
          },
          { status: 201 },
        );
      }

      const chunks = await splitIntoChunks(rawText);
      const chunkRows = await buildChunkRows({
        chunks,
        savedItem,
      });

      await prisma.chunk.createMany({
        data: chunkRows,
      });

      return Response.json(
        { success: true, indexed: true, item: savedItem },
        { status: 201 },
      );
    } catch (error) {
      return Response.json(
        {
          success: true,
          indexed: false,
          warning: `Saved to the database, but indexing failed: ${error.message}`,
          item: savedItem,
        },
        { status: 201 },
      );
    }
  } catch (error) {
    return Response.json(
      { error: error.message || "Could not save this item." },
      { status: 500 },
    );
  }
}
