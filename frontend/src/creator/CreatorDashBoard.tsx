import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";

interface DashboardData {
  totalSubscribers: number;
  monthlyEarnings: number;
  activeMembers: number;
  postCount: number;
  recentPosts: {
    id: string;
    title: string;
    access: string;
    status: string;
    createdAt: string;
  }[];
}

export default function CreatorDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardData>("/creator/dashboard")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading dashboard…</p>;
  if (!data) return <p className="text-sm text-rose-600">Failed to load dashboard.</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Creator Dashboard</h1>
          <p className="text-sm text-slate-500">
            Track subscribers, earnings and recent posts.
          </p>
        </div>
        <Link
          to="/creator/posts/new"
          className="rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
        >
          + Create New Post
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Subscribers</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{data.totalSubscribers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Monthly Earnings</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">NPR {data.monthlyEarnings}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Active Members</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{data.activeMembers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Posts</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{data.postCount}</p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Recent Posts</h2>
        {data.recentPosts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No posts yet. Create your first post!</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2">Post</th>
                  <th className="py-2">Access</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentPosts.map((post) => (
                  <tr key={post.id} className="border-b border-slate-100">
                    <td className="py-2.5 font-medium text-slate-800">{post.title}</td>
                    <td className="py-2.5 text-slate-600">{post.access}</td>
                    <td className="py-2.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {post.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}