import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../lib/api";

export default function EditPost() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [access, setAccess] = useState("Everyone");
  const [status, setStatus] = useState("Published");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiFetch<any>(`/creator/posts/${postId}`)
      .then((p) => {
        setTitle(p.title ?? "");
        setExcerpt(p.excerpt ?? "");
        setContent(p.content ?? "");
        setMediaUrl(p.mediaUrl ?? "");   // ← key fix: load existing image
        setAccess(p.access ?? "Everyone");
        setStatus(p.status ?? "Published");
        setLoaded(true);
      })
      .catch(() => setError("Failed to load post"));
  }, [postId]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/creator/posts/${postId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          excerpt,
          content,
          mediaUrl: mediaUrl.trim() || null, // empty string → null → clears the image
          access,
          status,
        }),
      });
      navigate("/creator/posts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (!loaded && !error) return <p className="text-slate-500">Loading…</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-950">Edit Post</h1>
      {error && <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Excerpt</label>
          <input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Content</label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Media URL</label>
          <input
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://… (leave empty to remove image)"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
          {mediaUrl && (
            <div className="mt-3">
              <img src={mediaUrl} alt="preview" className="max-h-48 rounded-xl" />
              <button
                type="button"
                onClick={() => setMediaUrl("")}
                className="mt-2 text-sm font-medium text-red-600 hover:text-red-700"
              >
                Remove image
              </button>
            </div>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Access</label>
          <select value={access} onChange={(e) => setAccess(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
            <option value="Everyone">Everyone (Public)</option>
            <option value="Basic">Basic Members</option>
            <option value="Pro">Pro Members</option>
            <option value="Premium">Premium Members</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
        <button onClick={handleSave} disabled={saving} className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50">
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}