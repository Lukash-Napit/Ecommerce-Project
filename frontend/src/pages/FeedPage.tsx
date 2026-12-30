import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../lib/api";

interface FeedPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  mediaUrl: string | null;
  access: string;
  creatorName: string;
  creatorAvatar: string;
  createdAt: string;
}

export default function FeedPage() {
  const { token } = useAuth();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeed() {
      try {
        const res = await fetch(`${API_BASE}/feed`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts);
        }
      } catch (err) {
        console.error("Failed to load feed:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFeed();
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-500">Loading feed...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Your Feed</h1>
        
        {posts.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-slate-500">No posts yet. Subscribe to creators to see their content!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <article key={post.id} className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <img
                    src={post.creatorAvatar || "/avatars/avatar-1.png"}
                    alt={post.creatorName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-semibold text-slate-900">{post.creatorName}</p>
                    <p className="text-sm text-slate-500">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="ml-auto rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                    {post.access}
                  </span>
                </div>

                <h2 className="mb-2 text-xl font-bold text-slate-900">{post.title}</h2>
                {post.excerpt && <p className="mb-4 text-slate-600">{post.excerpt}</p>}
                
                {post.mediaUrl && (
                  <img
                    src={post.mediaUrl}
                    alt={post.title}
                    className="mb-4 w-full rounded-xl object-cover"
                    style={{ maxHeight: "400px" }}
                  />
                )}

                <p className="whitespace-pre-wrap text-slate-700">{post.content}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}