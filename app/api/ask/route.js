import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { askSchema } from "@/lib/validators";
import { answerWithContext, searchUserChunks } from "@/lib/rag";

export async function POST(request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = askSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid question." },
        { status: 400 },
      );
    }

    const { question } = parsed.data;
    const chunks = await searchUserChunks({
      question,
      userId: session.user.id,
    });

    if (chunks.length === 0) {
      return Response.json({
        answer: "I do not know from your saved knowledge yet.",
        sources: [],
      });
    }

    const answer = await answerWithContext({ question, chunks });
    const uniqueSources = new Map();

    for (const chunk of chunks) {
      const metadata = chunk.metadata;
      if (metadata?.savedItemId && !uniqueSources.has(metadata.savedItemId)) {
        uniqueSources.set(metadata.savedItemId, {
          savedItemId: metadata.savedItemId,
          title: metadata.title,
          url: metadata.url || null,
          type: metadata.type,
        });
      }
    }

    return Response.json({
      answer,
      sources: Array.from(uniqueSources.values()),
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Could not answer this question." },
      { status: 500 },
    );
  }
}
