import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { formatDate } from "../utils";
import type {
  AdminPost,
  PostAccess,
  PostModerationStatus,
} from "../types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

function accessTone(access: PostAccess) {
  if (access === "Premium") return "amber";
  if (access === "Pro") return "purple";
  if (access === "Basic") return "blue";
  return "slate";
}

export default function AdminPosts() {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"ALL" | PostModerationStatus>("ALL");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setPosts(await adminApi.getPosts());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const changeStatus = async (
    postId: string,
    nextStatus: PostModerationStatus
  ) => {
    try {
      const updated = await adminApi.updatePostStatus(postId, nextStatus);
      setPosts((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && posts.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  const filteredPosts = posts.filter((post) => {
    const matchesQuery = `${post.title} ${post.creatorName} ${post.category}`
      .toLowerCase()
      .includes(query.toLowerCase());

    return matchesQuery && (status === "ALL" || post.status === status);
  });

  return (
    <>
      <PageHeader
        title="Posts"
        description="Review published content, flag policy issues and remove unsafe posts."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search post, creator or category"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />

          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "ALL" | PostModerationStatus)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-purple-500"
          >
            <option value="ALL">All status</option>
            <option value="Published">Published</option>
            <option value="Flagged">Flagged</option>
            <option value="Removed">Removed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Post</th>
                <th className="px-5 py-3 font-semibold">Creator</th>
                <th className="px-5 py-3 font-semibold">Access</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 text-right font-semibold">
                  Moderation
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState message="No posts match your filters." />
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={post.id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <p className="max-w-xs font-semibold text-slate-800">
                        {post.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {post.category}
                        {post.reportCount > 0
                          ? ` · ${post.reportCount} reports`
                          : ""}
                      </p>
                    </td>

                    <td className="px-5 py-3">
                      <p className="text-slate-700">{post.creatorName}</p>
                      <p className="text-xs text-slate-500">
                        @{post.creatorUsername}
                      </p>
                    </td>

                    <td className="px-5 py-3">
                      <Badge tone={accessTone(post.access)}>
                        {post.access}
                      </Badge>
                    </td>

                    <td className="px-5 py-3">
                      <Badge
                        tone={
                          post.status === "Published"
                            ? "green"
                            : post.status === "Flagged"
                              ? "amber"
                              : "red"
                        }
                      >
                        {post.status}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(post.createdAt)}
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        {post.status === "Published" ? (
                          <button
                            type="button"
                            onClick={() => void changeStatus(post.id, "Flagged")}
                            className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                          >
                            Flag
                          </button>
                        ) : null}

                        {post.status !== "Removed" ? (
                          <button
                            type="button"
                            onClick={() => void changeStatus(post.id, "Removed")}
                            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void changeStatus(post.id, "Published")
                            }
                            className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}