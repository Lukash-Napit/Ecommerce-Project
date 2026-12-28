import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface PaymentRow {
  id: string;
  creatorName: string;
  creatorUsername: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  status: string;
  date: string;
}

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<PaymentRow[]>("/payments/me")
      .then(setPayments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="p-10 text-center text-sm text-slate-500">Loading history…</p>;
  if (error) return <p className="p-10 text-center text-sm text-rose-600">{error}</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-950">Payment History</h1>
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No payments yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Gross</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.creatorName}
                    <span className="block text-xs text-slate-400">@{p.creatorUsername}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(p.date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-slate-800">NPR {p.grossAmount}</td>
                  <td className="px-4 py-3 text-slate-600">NPR {p.platformFee}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        p.status === "Successful"
                          ? "bg-emerald-50 text-emerald-700"
                          : p.status === "Pending"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}