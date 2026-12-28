import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../lib/api";

export default function CreatePost() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [access, setAccess] = useState<"Everyone" | "Basic" | "Pro" | "Premium">("Everyone");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submitPost = async (status: "Draft" | "Published") => {
    setError("");
    setSaving(true);

    try {
      await apiFetch("/creator/posts", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          excerpt: excerpt.trim(),
          content: content.trim(),
          mediaUrl: mediaUrl.trim() || undefined,
          access,
          status,
        }),
      });
      navigate("/creator/posts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPost("Published");
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-950">Create New Post</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter post title..."
            required
            minLength={2}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Excerpt / teaser (shown when locked)
          </label>
          <input
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short preview for non-members..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Content</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder="Write your content here..."
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Media URL (optional)
          </label>
          <input
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">
            Access — Who can view this post?
          </p>
          <div className="space-y-2 text-sm">
            {(
              [
                ["Everyone", "Everyone (Public)"],
                ["Basic", "Basic Members"],
                ["Pro", "Pro Members"],
                ["Premium", "Premium Members"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="access"
                  checked={access === value}
                  onChange={() => setAccess(value)}
                  className="accent-purple-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {error ? (
          <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
        ) : null}

        <div className="flex gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void submitPost("Draft")}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}