import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface AnalyticsData {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  flaggedPosts: number;
  removedPosts: number;
  totalSubscribers: number;
  subscribersByTier: { tierId: string; tierName: string; subscribers: number }[];
  totalRevenue: number;
  totalEarnings: number;
}

export default function CreatorAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    apiFetch<AnalyticsData>("/creator/analytics").then(setData);
  }, []);

  if (!data) return <p className="text-sm text-slate-500">Loading analytics…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Analytics</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Total Posts</p>
          <p className="mt-1 text-2xl font-bold">{data.totalPosts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Published</p>
          <p className="mt-1 text-2xl font-bold">{data.publishedPosts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Subscribers</p>
          <p className="mt-1 text-2xl font-bold">{data.totalSubscribers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Net Earnings</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">NPR {data.totalEarnings}</p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Subscribers by Tier</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {data.subscribersByTier.map((t) => (
            <li key={t.tierId} className="flex justify-between">
              <span>{t.tierName}</span>
              <span className="font-semibold">{t.subscribers}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}