"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

function ChatbotIcon() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
      AI
    </span>
  );
}

export default function ChatClient({
  initialMessages,
  initialChatSessions,
  initialChatSessionId,
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [chatSessions, setChatSessions] = useState(initialChatSessions);
  const [activeChatSessionId, setActiveChatSessionId] = useState(
    initialChatSessionId,
  );
  const [message, setMessage] = useState("");
  const [sources, setSources] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadChat(chatSessionId) {
    setStatus("");
    setSources([]);
    setActiveChatSessionId(chatSessionId);
    setLoading(true);

    const response = await fetch(
      `/api/chat?chatSessionId=${encodeURIComponent(chatSessionId)}`,
    );
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(data.error || "Could not load chat.");
      return;
    }

    setMessages(data.messages || []);
  }

  async function createNewChat() {
    setStatus("");
    setSources([]);
    setLoading(true);

    const response = await fetch("/api/chat/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New chat" }),
    });
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(data.error || "Could not create chat.");
      return;
    }

    setChatSessions((currentSessions) => [
      data.chatSession,
      ...currentSessions,
    ]);
    setActiveChatSessionId(data.chatSession.id);
    setMessages([]);
  }

  async function sendMessage(event) {
    event.preventDefault();

    if (!message.trim()) {
      return;
    }

    const draft = message;
    const pendingMessage = {
      id: `pending-${Date.now()}`,
      role: "USER",
      content: draft,
      createdAt: new Date().toISOString(),
    };

    setMessages((currentMessages) => [...currentMessages, pendingMessage]);
    setMessage("");
    setSources([]);
    setStatus("");
    setLoading(true);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: draft,
        chatSessionId: activeChatSessionId || undefined,
      }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(data.error || "Could not send message.");
      setMessages((currentMessages) =>
        currentMessages.filter((item) => item.id !== pendingMessage.id),
      );
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages.filter((item) => item.id !== pendingMessage.id),
      data.userMessage,
      data.assistantMessage,
    ]);
    setActiveChatSessionId(data.chatSessionId);
    setChatSessions((currentSessions) => {
      const existingSession = currentSessions.find(
        (item) => item.id === data.chatSessionId,
      );

      if (!existingSession) {
        return [
          {
            id: data.chatSessionId,
            title: draft.slice(0, 60),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...currentSessions,
        ];
      }

      return [
        { ...existingSession, title: draft.slice(0, 60) },
        ...currentSessions.filter((item) => item.id !== data.chatSessionId),
      ];
    });
    setSources(data.sources || []);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-6xl flex-col">
      <header className="flex flex-col gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ChatbotIcon />
          <div>
            <h1 className="text-3xl font-semibold tracking-normal">Chatbot</h1>
            <p className="mt-1 text-sm text-zinc-600">
              Chat with your saved bookmarks and notes.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-secondary" href="/">
            Home
          </Link>
          <Link className="btn-secondary" href="/items">
            Saved Items
          </Link>
        </div>
      </header>

      {status ? (
        <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {status}
        </p>
      ) : null}

      <div className="mt-4 grid flex-1 gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm">
          <button
            className="btn-primary w-full"
            type="button"
            onClick={createNewChat}
            disabled={loading}
          >
            New chat
          </button>
          <div className="mt-3 space-y-2">
            {chatSessions.length === 0 ? (
              <p className="rounded-md bg-stone-50 p-3 text-sm text-zinc-600">
                No chats yet.
              </p>
            ) : (
              chatSessions.map((chatSession) => (
                <button
                  key={chatSession.id}
                  className={`w-full rounded-md border px-3 py-2 text-left text-sm transition ${
                    chatSession.id === activeChatSessionId
                      ? "border-teal-700 bg-teal-50 text-teal-950"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                  }`}
                  type="button"
                  onClick={() => loadChat(chatSession.id)}
                >
                  <span className="line-clamp-2 font-semibold">
                    {chatSession.title || "New chat"}
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="flex flex-1 flex-col rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="rounded-md bg-stone-50 p-4 text-sm text-zinc-600">
              Start a normal chat, or ask about your saved URLs and notes.
              Follow-up messages will use this chat as memory.
            </div>
          ) : (
            messages.map((item) => {
              const isUser = item.role === "USER";

              return (
                <div
                  key={item.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "bg-teal-700 text-white"
                        : "border border-zinc-200 bg-stone-50 text-zinc-900"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{item.content}</p>
                  </div>
                </div>
              );
            })
          )}
          {loading ? (
            <div className="flex justify-start">
              <div className="rounded-lg border border-zinc-200 bg-stone-50 px-4 py-3 text-sm text-zinc-600">
                Thinking...
              </div>
            </div>
          ) : null}
          <div ref={messagesEndRef} />
        </div>

        {sources.length > 0 ? (
          <div className="border-t border-zinc-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-zinc-700">Sources</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {sources.map((source) => (
                <li key={source.savedItemId} className="text-sm">
                  {source.url ? (
                    <a
                      className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-teal-700 underline"
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {source.title}
                    </a>
                  ) : (
                    <span className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-zinc-700">
                      {source.title}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form className="border-t border-zinc-200 p-4" onSubmit={sendMessage}>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              className="input flex-1"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask a follow-up about your saved knowledge..."
              required
            />
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send"}
            </button>
          </div>
        </form>
        </section>
      </div>
    </div>
  );
}
