import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface SubItem {
  id: string;
  status: string;
  tier: { name: string; price: number } | null;
  creator: { name: string; username: string; avatarUrl: string; category: string } | null;
}

interface PaymentItem {
  id: string;
  creatorName: string;
  grossAmount: number;
  status: string;
}

export default function SupporterDashboard() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<SubItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<SubItem[]>("/subscriptions/me"),
      apiFetch<PaymentItem[]>("/payments/me"),
    ])
      .then(([subs, pays]) => {
        setSubscriptions(subs);
        setPayments(pays);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="p-10 text-center text-sm text-slate-500">Loading dashboard…</p>;

  const activeSubs = subscriptions.filter((s) => s.status === "Active");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-950">
        Welcome back, {user?.name}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage your memberships and recent payments.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Active Memberships</h2>
            <Link to="/supporter/memberships" className="text-xs font-semibold text-purple-600">
              View all
            </Link>
          </div>
          {activeSubs.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No active memberships yet.{" "}
              <Link to="/explore" className="font-semibold text-purple-600">
                Explore creators
              </Link>
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activeSubs.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                  <img
                    src={s.creator?.avatarUrl || "https://via.placeholder.com/40"}
                    alt={s.creator?.name || "Creator"}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/creator/${s.creator?.username}`}
                      className="block truncate font-semibold text-slate-900"
                    >
                      {s.creator?.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {s.tier?.name} · NPR {s.tier?.price}/month
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Payments</h2>
            <Link to="/supporter/payment-history" className="text-xs font-semibold text-purple-600">
              View all
            </Link>
          </div>
          {payments.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No payments yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {payments.slice(0, 4).map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{p.creatorName}</span>
                  <span className="font-semibold text-slate-900">NPR {p.grossAmount}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}