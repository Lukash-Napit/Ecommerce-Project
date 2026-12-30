import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";

interface Membership {
  id: string; status: string; joinedAt: string; expiresAt: string | null;
  tier: { id: string; name: string; price: number } | null;
  creator: { id: string; name: string; username: string; avatarUrl: string; category: string } | null;
}

export default function MyMembershipsPage() {
  const [items, setItems] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = () => apiFetch<Membership[]>("/subscriptions/me").then(setItems).catch(() => setItems([])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const cancel = async (id: string) => {
    if (!confirm("Cancel this membership? You keep access until the period ends.")) return;
    setMsg("");
    try { await apiFetch(`/subscriptions/${id}/cancel`, { method: "PATCH" }); load(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Failed to cancel"); }
  };

  const badge = (s: string) => s === "Active" ? "bg-green-100 text-green-700" : s === "Cancelled" ? "bg-slate-100 text-slate-500" : "bg-amber-100 text-amber-700";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">My Memberships</h1>
      {msg && <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{msg}</div>}
      {loading ? <p className="mt-8 text-slate-500">Loading…</p> : items.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-white p-12 text-center shadow-sm">
          <p className="text-slate-500">No memberships yet.</p>
          <Link to="/explore" className="mt-4 inline-block rounded-xl bg-purple-700 px-6 py-2 text-white hover:bg-purple-800">Explore creators</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {items.map((m) => (
            <div key={m.id} className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
              <img src={m.creator?.avatarUrl || "/avatars/avatar-1.png"} alt="" className="h-12 w-12 rounded-full object-cover" />
              <div className="flex-1">
                <p className="font-semibold text-slate-900">{m.creator?.name ?? "Unknown"} · {m.tier?.name ?? "Tier"}</p>
                <p className="text-sm text-slate-500">{m.expiresAt ? `Until ${new Date(m.expiresAt).toLocaleDateString()}` : "No expiry"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${badge(m.status)}`}>{m.status}</span>
              {m.status === "Active" && (
                <button onClick={() => cancel(m.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">Cancel</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}