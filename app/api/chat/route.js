import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { chatSchema } from "@/lib/validators";
import {
  answerAsGeneralChatbot,
  answerWithContext,
  searchUserChunks,
} from "@/lib/rag";

function buildSources(chunks) {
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

  return Array.from(uniqueSources.values());
}

function shouldUseSavedKnowledge(message) {
  const normalizedMessage = message.trim().toLowerCase();

  if (/^(hi|hello|hey|yo|thanks|thank you|ok|okay)\b[!.?]*$/.test(normalizedMessage)) {
    return false;
  }

  return /\b(saved|bookmark|bookmarks|note|notes|url|urls|link|links|source|sources|item|items|knowledge|youtube|video|manga|chapter|academic|academics|summarize|summary|what do my|from my)\b/.test(
    normalizedMessage,
  );
}

function getLocalReply(message) {
  const normalizedMessage = message.trim().toLowerCase();

  if (/^(hi|hello|hey|yo)\b[!.?]*$/.test(normalizedMessage)) {
    return "Hi. What would you like to work on?";
  }

  if (/^(thanks|thank you|ty)\b[!.?]*$/.test(normalizedMessage)) {
    return "You are welcome.";
  }

  if (/^(ok|okay|cool|nice)\b[!.?]*$/.test(normalizedMessage)) {
    return "Got it.";
  }

  return null;
}

export async function GET(request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const chatSessionId = searchParams.get("chatSessionId");

  if (!chatSessionId) {
    return Response.json({ messages: [] });
  }

  const chatSession = await prisma.chatSession.findFirst({
    where: {
      id: chatSessionId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!chatSession) {
    return Response.json({ error: "Chat not found." }, { status: 404 });
  }

  const messages = await prisma.chatMessage.findMany({
    where: { userId: session.user.id, chatSessionId },
    orderBy: { createdAt: "asc" },
    take: 60,
    select: {
      id: true,
      role: true,
      content: true,
      createdAt: true,
    },
  });

  return Response.json({ messages });
}

export async function POST(request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = chatSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid message." },
        { status: 400 },
      );
    }

    const { message } = parsed.data;
    let { chatSessionId } = parsed.data;

    if (chatSessionId) {
      const existingSession = await prisma.chatSession.findFirst({
        where: {
          id: chatSessionId,
          userId: session.user.id,
        },
        select: { id: true },
      });

      if (!existingSession) {
        return Response.json({ error: "Chat not found." }, { status: 404 });
      }
    } else {
      const newSession = await prisma.chatSession.create({
        data: {
          title: message.slice(0, 60),
          userId: session.user.id,
        },
        select: { id: true },
      });
      chatSessionId = newSession.id;
    }

    const recentMessages = await prisma.chatMessage.findMany({
      where: { userId: session.user.id, chatSessionId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        role: true,
        content: true,
      },
    });
    const chatHistory = recentMessages.reverse();
    const useSavedKnowledge = shouldUseSavedKnowledge(message);
    let chunks = [];

    if (useSavedKnowledge) {
      const searchQuestion = [
        ...chatHistory.slice(-4).map((item) => item.content),
        message,
      ]
        .join("\n")
        .slice(-2000);
      chunks = await searchUserChunks({
        question: searchQuestion,
        userId: session.user.id,
        limit: 4,
      });
    }

    const userMessage = await prisma.chatMessage.create({
      data: {
        role: "USER",
        content: message,
        userId: session.user.id,
        chatSessionId,
      },
      select: {
        id: true,
        role: true,
        content: true,
        createdAt: true,
      },
    });

    const relevantChunks = useSavedKnowledge
      ? chunks.filter((chunk) => chunk.score >= 0.35)
      : [];
    const localReply = getLocalReply(message);
    const answer = localReply
      ? localReply
      : relevantChunks.length > 0
        ? await answerWithContext({
            question: message,
            chunks: relevantChunks,
            chatHistory,
          })
        : await answerAsGeneralChatbot({ message, chatHistory });

    const assistantMessage = await prisma.chatMessage.create({
      data: {
        role: "ASSISTANT",
        content: answer,
        userId: session.user.id,
        chatSessionId,
      },
      select: {
        id: true,
        role: true,
        content: true,
        createdAt: true,
      },
    });

    await prisma.chatSession.update({
      where: { id: chatSessionId },
      data: {
        title: message.slice(0, 60),
      },
    });

    return Response.json({
      chatSessionId,
      userMessage,
      assistantMessage,
      sources: buildSources(relevantChunks),
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Could not send chat message." },
      { status: 500 },
    );
  }
}
