import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface EarningsData {
  totalGross: number;
  totalPlatformFee: number;
  totalNet: number;
  payments: {
    id: string;
    grossAmount: number;
    platformFee: number;
    netAmount: number;
    date: string;
  }[];
}

export default function CreatorEarnings() {
  const [data, setData] = useState<EarningsData | null>(null);

  useEffect(() => {
    apiFetch<EarningsData>("/creator/earnings").then(setData);
  }, []);

  if (!data) return <p className="text-sm text-slate-500">Loading earnings…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Earnings</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Gross</p>
          <p className="mt-1 text-xl font-bold text-slate-950">NPR {data.totalGross}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Platform Fee</p>
          <p className="mt-1 text-xl font-bold text-slate-950">NPR {data.totalPlatformFee}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase text-slate-500">Net Earnings</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">NPR {data.totalNet}</p>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Gross</th>
              <th className="px-4 py-3">Fee</th>
              <th className="px-4 py-3">Net</th>
            </tr>
          </thead>
          <tbody>
            {data.payments.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-3">{new Date(p.date).toLocaleDateString()}</td>
                <td className="px-4 py-3">NPR {p.grossAmount}</td>
                <td className="px-4 py-3">NPR {p.platformFee}</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">NPR {p.netAmount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}