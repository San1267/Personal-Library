import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scrapeWebpage } from "@/lib/scrape";
import { buildChunkRows, splitIntoChunks } from "@/lib/rag";
import { updateItemSchema } from "@/lib/validators";

export async function PATCH(request, { params }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const existingItem = await prisma.savedItem.findFirst({
    where: {
      id,
      userId: session.user.id,
    },
  });

  if (!existingItem) {
    return Response.json({ error: "Saved item not found." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateItemSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid item data." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const category = data.category?.trim() || "General";
    let title = data.title;
    let url = null;
    let rawText = "";
    let summary = null;
    let imageSummary = null;
    let imageUrls = [];

    if (data.type === "URL") {
      url = data.url;
      try {
        const scraped = await scrapeWebpage(data.url);
        title = data.title || scraped.title;
        rawText = scraped.rawText;
        imageSummary = scraped.imageSummary || null;
        imageUrls = scraped.imageUrls || [];
      } catch (error) {
        rawText = "";
        summary = `Scrape failed: ${error.message}`;
      }
    }

    if (data.type === "TEXT") {
      rawText = data.text;
    }

    const updatedItem = await prisma.savedItem.update({
      where: { id: existingItem.id },
      data: {
        type: data.type,
        category,
        title,
        url,
        rawText,
        summary,
        imageSummary,
        imageUrls,
      },
    });

    await prisma.chunk.deleteMany({
      where: { savedItemId: updatedItem.id },
    });

    if (!rawText.trim()) {
      return Response.json({
        success: true,
        indexed: false,
        warning: "Saved item updated, but there was no text to index.",
        item: updatedItem,
      });
    }

    const chunks = await splitIntoChunks(rawText);
    const chunkRows = await buildChunkRows({
      chunks,
      savedItem: updatedItem,
    });

    await prisma.chunk.createMany({
      data: chunkRows,
    });

    return Response.json({
      success: true,
      indexed: true,
      item: updatedItem,
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Could not update this saved item." },
      { status: 500 },
    );
  }
}
