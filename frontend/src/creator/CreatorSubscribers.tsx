import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface SubscriberRow {
  id: string;
  name: string;
  email: string;
  username: string;
  tierName: string;
  joinedAt: string;
}

export default function CreatorSubscribers() {
  const [rows, setRows] = useState<SubscriberRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<SubscriberRow[]>("/creator/subscribers")
      .then(setRows)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Subscribers</h1>
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading subscribers…</p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No subscribers yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Supporter</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">@{r.username}</td>
                  <td className="px-4 py-3 font-medium text-purple-700">{r.tierName}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(r.joinedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}