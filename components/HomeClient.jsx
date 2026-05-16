"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import UserAvatar from "@/components/UserAvatar";

export default function HomeClient({ user }) {
  const [urlForm, setUrlForm] = useState({ url: "", title: "" });
  const [textForm, setTextForm] = useState({ title: "", text: "" });
  const [urlCategory, setUrlCategory] = useState("General");
  const [textCategory, setTextCategory] = useState("General");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState("");

  async function saveUrl(event) {
    event.preventDefault();
    setLoading("url");
    setStatus("Saving URL and building local embeddings...");

    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "URL",
        url: urlForm.url,
        title: urlForm.title || undefined,
        category: urlCategory,
      }),
    });

    const data = await response.json();
    setLoading("");

    if (!response.ok) {
      setStatus(data.error || "Could not save URL.");
      return;
    }

    setUrlForm({ url: "", title: "" });
    setStatus(data.indexed ? "URL saved and indexed." : data.warning || "URL saved to the database.");
  }

  async function saveText(event) {
    event.preventDefault();
    setLoading("text");
    setStatus("Saving note and building local embeddings...");

    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "TEXT",
        title: textForm.title,
        text: textForm.text,
        category: textCategory,
      }),
    });

    const data = await response.json();
    setLoading("");

    if (!response.ok) {
      setStatus(data.error || "Could not save note.");
      return;
    }

    setTextForm({ title: "", text: "" });
    setStatus(data.indexed ? "Text note saved and indexed." : data.warning || "Text note saved to the database.");
  }

  async function askQuestion(event) {
    event.preventDefault();
    setLoading("ask");
    setStatus("");
    setAnswer("");
    setSources([]);

    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    const data = await response.json();
    setLoading("");

    if (!response.ok) {
      setStatus(data.error || "Could not answer your question.");
      return;
    }

    setAnswer(data.answer);
    setSources(data.sources || []);
  }

  return (
    <main className="min-h-screen bg-[#f8fbff] px-4 py-6 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-xl shadow-slate-200/60 backdrop-blur">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-sm font-black text-white shadow-lg shadow-blue-200">
                RH
              </span>
              <div>
                <h1 className="text-2xl font-black tracking-normal text-slate-950">
                  RecallHub
                </h1>
                <p className="text-sm font-medium text-slate-500">
                  Save, organize, and chat with your knowledge.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link className="btn-primary gap-2" href="/chat" title="Chatbot">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold text-white">
                  AI
                </span>
                Chatbot
              </Link>
              <Link className="btn-secondary" href="/items">
                Saved Items
              </Link>
              <button className="btn-secondary" type="button" onClick={() => signOut()}>
                Logout
              </button>
              <UserAvatar user={user} />
            </div>
          </div>
        </header>

        {status ? (
          <p className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-900">
            {status}
          </p>
        ) : null}

        <section className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            ["Quick Save", "URLs, notes, videos"],
            ["AI Chat", "Ask follow-up questions"],
            ["Categories", "Manga, academics, more"],
            ["Visual Context", "Image-aware link saves"],
          ].map(([title, description]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="mb-4 block h-10 w-10 rounded-2xl bg-blue-50" />
              <h2 className="font-bold text-slate-950">{title}</h2>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <section className="panel">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-blue-600">Capture</p>
                <h2 className="section-title">Save URL</h2>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                Link
              </span>
            </div>
            <form className="mt-4 space-y-4" onSubmit={saveUrl}>
              <label className="field-label" htmlFor="url">
                URL
                <input
                  id="url"
                  className="input"
                  type="url"
                  value={urlForm.url}
                  onChange={(event) => setUrlForm({ ...urlForm, url: event.target.value })}
                  placeholder="https://example.com"
                  required
                />
              </label>
              <label className="field-label" htmlFor="urlTitle">
                Optional custom title
                <input
                  id="urlTitle"
                  className="input"
                  value={urlForm.title}
                  onChange={(event) => setUrlForm({ ...urlForm, title: event.target.value })}
                  placeholder="A readable name"
                />
              </label>
              <label className="field-label" htmlFor="urlCategory">
                Category
                <input
                  id="urlCategory"
                  className="input"
                  value={urlCategory}
                  onChange={(event) => setUrlCategory(event.target.value)}
                  placeholder="Manga, Academics, Research"
                />
              </label>
              <button className="btn-primary" type="submit" disabled={loading === "url"}>
                {loading === "url" ? "Saving..." : "Save URL"}
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-blue-600">Write</p>
                <h2 className="section-title">Save Text Note</h2>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                Note
              </span>
            </div>
            <form className="mt-4 space-y-4" onSubmit={saveText}>
              <label className="field-label" htmlFor="noteTitle">
                Title
                <input
                  id="noteTitle"
                  className="input"
                  value={textForm.title}
                  onChange={(event) => setTextForm({ ...textForm, title: event.target.value })}
                  placeholder="My ML Notes"
                  required
                />
              </label>
              <label className="field-label" htmlFor="noteText">
                Text
                <textarea
                  id="noteText"
                  className="textarea"
                  value={textForm.text}
                  onChange={(event) => setTextForm({ ...textForm, text: event.target.value })}
                  placeholder="Machine learning is..."
                  required
                />
              </label>
              <label className="field-label" htmlFor="textCategory">
                Category
                <input
                  id="textCategory"
                  className="input"
                  value={textCategory}
                  onChange={(event) => setTextCategory(event.target.value)}
                  placeholder="Manga, Academics, Research"
                />
              </label>
              <button className="btn-primary" type="submit" disabled={loading === "text"}>
                {loading === "text" ? "Saving..." : "Save Text Note"}
              </button>
            </form>
          </section>
        </div>

        <section className="panel mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-600">Search</p>
              <h2 className="section-title">Ask Your Saved Knowledge</h2>
            </div>
            <Link className="btn-secondary" href="/chat">
              Open full chatbot
            </Link>
          </div>
          <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={askQuestion}>
            <input
              className="input flex-1"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="What do my saved notes say about embeddings?"
              required
            />
            <button className="btn-primary" type="submit" disabled={loading === "ask"}>
              {loading === "ask" ? "Asking..." : "Ask"}
            </button>
          </form>
          {answer ? (
            <div className="mt-5 rounded-md border border-zinc-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-zinc-700">Answer</h3>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-zinc-900">{answer}</p>
              {sources.length > 0 ? (
                <div className="mt-4">
                  <h3 className="text-sm font-semibold text-zinc-700">Sources</h3>
                  <ul className="mt-2 space-y-2">
                    {sources.map((source) => (
                      <li key={source.savedItemId} className="text-sm text-zinc-700">
                        <span className="font-semibold">{source.type}</span>{" "}
                        {source.url ? (
                          <a className="text-teal-700 underline" href={source.url} target="_blank" rel="noreferrer">
                            {source.title}
                          </a>
                        ) : (
                          <span>{source.title}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
