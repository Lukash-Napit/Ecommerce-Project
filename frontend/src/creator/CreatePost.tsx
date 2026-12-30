import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../lib/api";

// Compress image to max 1280px width, JPEG 0.82 quality (~1MB)
async function compressImage(file: File): Promise<Blob> {
  const img = document.createElement("img");
  img.src = URL.createObjectURL(file);
  await new Promise((resolve) => {
    img.onload = resolve;
    img.onerror = resolve;
  });

  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, width, height);

  return await new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.82);
  });
}

export default function CreatePost() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [access, setAccess] = useState("Everyone");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState("");
  const [mediaUrlManual, setMediaUrlManual] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File too large (max 5MB before compression)");
      return;
    }

    try {
      const compressed = await compressImage(file);
      const compressedFile = new File([compressed], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
      setMediaFile(compressedFile);
      setMediaPreview(URL.createObjectURL(compressed));
      setError("");
    } catch {
      setError("Failed to compress image");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setError("");

    try {
      let mediaUrl = mediaUrlManual.trim() || null;

      // Upload image if selected
      if (mediaFile) {
        const formData = new FormData();
        formData.append("file", mediaFile);

        const uploadRes = await fetch(`${API_BASE}/upload/image`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });

        if (!uploadRes.ok) {
          const data = await uploadRes.json().catch(() => ({}));
          throw new Error((data as any).message || "Upload failed");
        }

        const uploadData = await uploadRes.json();
        mediaUrl = uploadData.url;
      }

      // Create post
      const res = await fetch(`${API_BASE}/creator/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          excerpt,
          content,
          access,
          mediaUrl,
          status: "Published",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as any).message || "Failed to create post");
      }

      navigate("/creator/posts");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Create New Post</h1>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl bg-white p-8 shadow-sm">
          <div>
            <label className="mb-2 block font-medium text-slate-700">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Excerpt</label>
            <input
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={10}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Image (auto-compressed, max 2MB)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
            {mediaPreview && (
              <img src={mediaPreview} alt="Preview" className="mt-4 max-h-64 rounded-xl" />
            )}
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">…or paste an image URL</label>
            <input
              type="url"
              value={mediaUrlManual}
              onChange={(e) => setMediaUrlManual(e.target.value)}
              placeholder="https://example.com/image.jpg"
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Access</label>
            <select
              value={access}
              onChange={(e) => setAccess(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            >
              <option value="Everyone">Everyone (Public)</option>
              <option value="Basic">Basic Members</option>
              <option value="Pro">Pro Members</option>
              <option value="Premium">Premium Members</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
          >
            {uploading ? "Publishing..." : "Publish Post"}
          </button>
        </form>
      </div>
    </div>
  );
}