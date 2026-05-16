import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ChatClient from "@/components/ChatClient";

export default async function ChatPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/signin");
  }

  const chatSessions = await prisma.chatSession.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  const activeChatSessionId = chatSessions[0]?.id || null;
  const messages = activeChatSessionId
    ? await prisma.chatMessage.findMany({
        where: { userId: session.user.id, chatSessionId: activeChatSessionId },
        orderBy: { createdAt: "asc" },
        take: 60,
        select: {
          id: true,
          role: true,
          content: true,
          createdAt: true,
        },
      })
    : [];

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-6 text-zinc-950 sm:px-6 lg:px-8">
      <ChatClient
        initialChatSessionId={activeChatSessionId}
        initialChatSessions={chatSessions.map((chatSession) => ({
          ...chatSession,
          createdAt: chatSession.createdAt.toISOString(),
          updatedAt: chatSession.updatedAt.toISOString(),
        }))}
        initialMessages={messages.map((message) => ({
          ...message,
          createdAt: message.createdAt.toISOString(),
        }))}
      />
    </main>
  );
}
