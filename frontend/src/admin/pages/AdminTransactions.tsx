import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { formatCurrency, formatDate } from "../utils";
import type {
  AdminTransaction,
  PlatformSettings,
} from "../types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "../AdminUI";

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"ALL" | AdminTransaction["status"]>("ALL");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const [transactionData, settingsData] = await Promise.all([
        adminApi.getTransactions(),
        adminApi.getSettings(),
      ]);

      setTransactions(transactionData);
      setSettings(settingsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load transactions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState />;
  if (error && transactions.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }
  if (!settings) return null;

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesQuery =
      `${transaction.id} ${transaction.creatorName} ${transaction.creatorUsername}`
        .toLowerCase()
        .includes(query.toLowerCase());

    return matchesQuery && (status === "ALL" || transaction.status === status);
  });

  const totals = transactions.reduce(
    (accumulator, transaction) => {
      if (transaction.status === "Successful") {
        accumulator.gross += transaction.grossAmount;
        accumulator.fees += transaction.platformFee;
        accumulator.net += transaction.netAmount;
        accumulator.count += 1;
      }
      return accumulator;
    },
    { gross: 0, fees: 0, net: 0, count: 0 }
  );

  const exportCsv = () => {
    const rows = [
      [
        "Transaction ID",
        "Creator",
        "Creator username",
        "Gross amount",
        "Platform fee",
        "Creator payout",
        "Status",
        "Date",
      ],
      ...filteredTransactions.map((transaction) => [
        transaction.id,
        transaction.creatorName,
        transaction.creatorUsername,
        transaction.grossAmount,
        transaction.platformFee,
        transaction.netAmount,
        transaction.status,
        transaction.date,
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "craftfund-transactions.csv";
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <>
      <PageHeader
        title="Transactions"
        description={`Membership payments and creator payouts. Platform fee: ${settings.platformFeePercent}%.`}
        action={
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </button>
        }
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Successful payments" value={totals.count} />
        <StatCard
          label="Gross volume"
          value={formatCurrency(totals.gross, settings.currency)}
        />
        <StatCard
          label={`Platform fees (${settings.platformFeePercent}%)`}
          value={formatCurrency(totals.fees, settings.currency)}
        />
        <StatCard
          label="Creator payouts"
          value={formatCurrency(totals.net, settings.currency)}
        />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search transaction, creator or username"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />

          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "ALL" | AdminTransaction["status"])
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-purple-500"
          >
            <option value="ALL">All status</option>
            <option value="Successful">Successful</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Transaction</th>
                <th className="px-5 py-3 font-semibold">Creator</th>
                <th className="px-5 py-3 font-semibold">Gross</th>
                <th className="px-5 py-3 font-semibold">Platform fee</th>
                <th className="px-5 py-3 font-semibold">Payout</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState message="No transactions match your filters." />
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction) => (
                  <tr key={transaction.id} className="border-t border-slate-100">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">
                      {transaction.id}
                    </td>

                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800">
                        {transaction.creatorName}
                      </p>
                      <p className="text-xs text-slate-500">
                        @{transaction.creatorUsername}
                      </p>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatCurrency(
                        transaction.grossAmount,
                        settings.currency
                      )}
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatCurrency(
                        transaction.platformFee,
                        settings.currency
                      )}
                    </td>

                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {formatCurrency(transaction.netAmount, settings.currency)}
                    </td>

                    <td className="px-5 py-3">
                      <Badge
                        tone={
                          transaction.status === "Successful"
                            ? "green"
                            : transaction.status === "Pending"
                              ? "amber"
                              : "red"
                        }
                      >
                        {transaction.status}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(transaction.date)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-3 text-xs text-slate-500">
        Platform fee is calculated as gross amount × {settings.platformFeePercent}%.
        Change it in Settings.
      </p>
    </>
  );
}