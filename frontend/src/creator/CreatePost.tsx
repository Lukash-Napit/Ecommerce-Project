import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../lib/api";

async function compressImage(file: File): Promise<Blob> {
  const img = document.createElement("img");
  img.src = URL.createObjectURL(file);
  await new Promise((r) => { img.onload = r; img.onerror = r; });
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.82));
}

export default function CreatePost() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [access, setAccess] = useState("Everyone");
  const [tiers, setTiers] = useState<string[]>([]);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState("");
  const [mediaUrlManual, setMediaUrlManual] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/creator/tiers`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.ok ? r.json() : [])
      .then((d) => setTiers((Array.isArray(d) ? d : []).filter((t: any) => t.isActive).map((t: any) => t.name)))
      .catch(() => setTiers([]));
  }, [token]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Only JPEG, PNG, WebP allowed"); return; }
    if (file.size > 5 * 1024 * 1024) { setError("File too large (max 5MB before compression)"); return; }
    try {
      const blob = await compressImage(file);
      const out = new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
      setMediaFile(out); setMediaPreview(URL.createObjectURL(blob)); setError("");
    } catch { setError("Failed to compress image"); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setUploading(true); setError("");
    try {
      let mediaUrl = mediaUrlManual.trim() || null;
      if (mediaFile) {
        const fd = new FormData(); fd.append("file", mediaFile);
        const r = await fetch(`${API_BASE}/upload/image`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error((d as any).message || "Upload failed"); }
        mediaUrl = (await r.json()).url;
      }
      const res = await fetch(`${API_BASE}/creator/posts`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, excerpt, content, access, mediaUrl, status: "Published" }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error((d as any).message || "Failed to create post"); }
      navigate("/creator/posts");
    } catch (err: any) { setError(err.message); } finally { setUploading(false); }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-950">Create New Post</h1>
      {error && <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label className="mb-1 block text-sm font-medium">Title</label><input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Excerpt</label><input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Content</label><textarea required rows={10} value={content} onChange={(e) => setContent(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Image (auto-compressed, max 2MB)</label><input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="w-full text-sm" />{mediaPreview && <img src={mediaPreview} alt="preview" className="mt-3 max-h-64 rounded-xl" />}</div>
        <div><label className="mb-1 block text-sm font-medium">…or paste an image URL</label><input type="url" value={mediaUrlManual} onChange={(e) => setMediaUrlManual(e.target.value)} placeholder="https://…" className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div>
          <label className="mb-1 block text-sm font-medium">Access</label>
          <select value={access} onChange={(e) => setAccess(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
            <option value="Everyone">Everyone (Public)</option>
            {tiers.map((t) => <option key={t} value={t}>{t} Members</option>)}
          </select>
          {tiers.length === 0 && <p className="mt-1 text-xs text-slate-500">Create tiers in Memberships to lock posts to them.</p>}
        </div>
        <button type="submit" disabled={uploading} className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50">{uploading ? "Publishing…" : "Publish Post"}</button>
      </form>
    </div>
  );
}