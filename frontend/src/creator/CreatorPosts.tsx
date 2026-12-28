import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";

interface PostRow {
  id: string;
  title: string;
  access: string;
  status: string;
  createdAt: string;
}

export default function CreatorPosts() {
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiFetch<PostRow[]>("/creator/posts")
      .then(setPosts)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this post?")) return;
    await apiFetch(`/creator/posts/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-950">My Posts</h1>
        <Link
          to="/creator/posts/new"
          className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700"
        >
          + Create Post
        </Link>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading posts…</p>
      ) : posts.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">No posts yet.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <h3 className="font-semibold text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-500">
                  Access: {post.access} · Status: {post.status} ·{" "}
                  {new Date(post.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  to={`/creator/posts/edit/${post.id}`}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(post.id)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}