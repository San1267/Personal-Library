"use client";

import { useState } from "react";

export default function SavedItemCard({ item }) {
  const [currentItem, setCurrentItem] = useState(item);
  const [isEditing, setIsEditing] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: item.title || "",
    category: item.category || "General",
    url: item.url || "",
    text: item.rawText || "",
  });
  const savedAt = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(currentItem.createdAt));

  async function saveEdit(event) {
    event.preventDefault();
    setLoading(true);
    setStatus("Updating saved item and rebuilding embeddings...");

    const body =
      currentItem.type === "URL"
        ? {
            type: "URL",
            title: form.title,
            category: form.category,
            url: form.url,
          }
        : {
            type: "TEXT",
            title: form.title,
            category: form.category,
            text: form.text,
          };

    const response = await fetch(`/api/items/${currentItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(data.error || "Could not update this item.");
      return;
    }

    setCurrentItem(data.item);
    setForm({
      title: data.item.title || "",
      category: data.item.category || "General",
      url: data.item.url || "",
      text: data.item.rawText || "",
    });
    setIsEditing(false);
    setStatus(
      data.indexed
        ? "Saved item updated and reindexed."
        : data.warning || "Saved item updated.",
    );
  }

  return (
    <article className="rounded-md border border-zinc-200 bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">
              {currentItem.type}
            </span>
            <span className="rounded bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800">
              {currentItem.category || "General"}
            </span>
            <h3 className="font-semibold">{currentItem.title || "Untitled"}</h3>
          </div>
          <p className="mt-2 text-xs text-zinc-500">Saved {savedAt}</p>
        </div>
        <button
          className="btn-secondary"
          type="button"
          onClick={() => {
            setStatus("");
            setIsEditing((value) => !value);
          }}
        >
          {isEditing ? "Cancel" : "Edit"}
        </button>
      </div>

      {status ? (
        <p className="mt-3 rounded-md bg-teal-50 p-3 text-sm text-teal-900">
          {status}
        </p>
      ) : null}

      {isEditing ? (
        <form className="mt-4 space-y-4" onSubmit={saveEdit}>
          <label className="field-label">
            Title
            <input
              className="input"
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              required
            />
          </label>
          <label className="field-label">
            Category
            <input
              className="input"
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
              placeholder="Manga, Academics, Research"
            />
          </label>
          {currentItem.type === "URL" ? (
            <label className="field-label">
              URL
              <input
                className="input"
                type="url"
                value={form.url}
                onChange={(event) =>
                  setForm({ ...form, url: event.target.value })
                }
                required
              />
            </label>
          ) : (
            <label className="field-label">
              Text
              <textarea
                className="textarea"
                value={form.text}
                onChange={(event) =>
                  setForm({ ...form, text: event.target.value })
                }
                required
              />
            </label>
          )}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save changes"}
          </button>
        </form>
      ) : currentItem.type === "URL" && currentItem.url ? (
        <>
          <a
            className="mt-2 block break-words text-sm text-teal-700 underline"
            href={currentItem.url}
            target="_blank"
            rel="noreferrer"
          >
            {currentItem.url}
          </a>
          {currentItem.summary ? (
            <p className="mt-2 text-sm leading-6 text-amber-700">
              {currentItem.summary}
            </p>
          ) : null}
          {currentItem.imageSummary ? (
            <p className="mt-3 rounded-md bg-stone-50 p-3 text-sm leading-6 text-zinc-700">
              {currentItem.imageSummary}
            </p>
          ) : null}
        </>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
          {currentItem.rawText}
        </p>
      )}
    </article>
  );
}
