import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";

interface SubscriptionItem {
  id: string;
  status: "Active" | "Cancelled";
  joinedAt: string;
  tier: { id: string; name: string; price: number } | null;
  creator: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    category: string;
  } | null;
}

export default function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<SubscriptionItem[]>("/subscriptions/me")
      .then(setSubscriptions)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load subscriptions")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="p-10 text-center text-sm text-slate-500">Loading subscriptions…</p>;
  }

  if (error) {
    return <p className="p-10 text-center text-sm text-rose-600">{error}</p>;
  }

  const active = subscriptions.filter((s) => s.status === "Active");
  const cancelled = subscriptions.filter((s) => s.status !== "Active");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-950">My Memberships</h1>
      <p className="mt-1 text-sm text-slate-500">
        Creators you support and your active tiers.
      </p>

      {subscriptions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">You have not joined any creator membership yet.</p>
          <Link
            to="/explore"
            className="mt-4 inline-block rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Explore Creators
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {active.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900">Active ({active.length})</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {active.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={sub.creator?.avatarUrl || "https://via.placeholder.com/48"}
                        alt={sub.creator?.name || "Creator"}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                      <div>
                        <Link
                          to={`/creator/${sub.creator?.username}`}
                          className="font-bold text-slate-900 hover:text-purple-600"
                        >
                          {sub.creator?.name || "Creator"}
                        </Link>
                        <p className="text-xs text-slate-500">
                          @{sub.creator?.username} · {sub.creator?.category}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                      <div>
                        <p className="font-semibold text-purple-700">
                          {sub.tier?.name} Membership
                        </p>
                        <p className="text-xs text-slate-500">
                          Joined {new Date(sub.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">
                          NPR {sub.tier?.price}/mo
                        </p>
                        <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cancelled.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900">Cancelled ({cancelled.length})</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {cancelled.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <p className="font-semibold text-slate-800">
                      {sub.creator?.name || "Creator"} — {sub.tier?.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Status: {sub.status}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}