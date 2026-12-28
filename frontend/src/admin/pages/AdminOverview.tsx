import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../api";
import { formatCurrency, formatDate } from "../utils";
import type { AdminOverview as AdminOverviewType } from "../types";
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "../AdminUI";

export default function AdminOverview() {
  const [data, setData] = useState<AdminOverviewType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setData(await adminApi.getOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!data) return null;

  const maxRevenue = Math.max(
    ...data.monthlyRevenue.map((item) => item.amount),
    1
  );

  return (
    <>
      <PageHeader
        title="Platform overview"
        description="Track users, creator verification, revenue, reports and content health across CraftFund."
        action={
          <div className="flex gap-2">
            <Link
              to="/admin/creators"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Review creators
            </Link>
            <Link
              to="/admin/reports"
              className="rounded-xl bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800"
            >
              Open reports
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total users" value={data.totalUsers} />
        <StatCard
          label="Verified creators"
          value={data.verifiedCreators}
          hint={`${data.pendingCreators} pending verification`}
        />
        <StatCard
          label="Active memberships"
          value={data.activeMemberships}
        />
        <StatCard
          label="Total revenue"
          value={formatCurrency(data.totalRevenue, data.currency)}
          hint="Gross successful payments"
        />
        <StatCard
          label={`Platform revenue (${data.platformFeePercent}%)`}
          value={formatCurrency(data.platformRevenue, data.currency)}
          hint="CraftFund fee share"
        />
        <StatCard
          label="Open reports"
          value={data.openReports}
          hint={`${data.flaggedPosts} flagged posts`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-950">
            Revenue — last 6 months
          </h2>
          <p className="text-xs text-slate-500">
            Successful payments, gross amount.
          </p>

          <div className="mt-4 flex h-44 items-end gap-3">
            {data.monthlyRevenue.map((item) => (
              <div
                key={item.label}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <div className="flex h-36 w-full items-end rounded-t-lg bg-slate-100">
                  <div
                    className="w-full rounded-t-lg bg-purple-600"
                    style={{
                      height: `${Math.max(
                        (item.amount / maxRevenue) * 100,
                        item.amount > 0 ? 4 : 0
                      )}%`,
                    }}
                    title={formatCurrency(item.amount, data.currency)}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-950">Open reports</h2>
          <p className="mt-1 text-xs text-slate-500">
            Newest unresolved reports.
          </p>

          <div className="mt-4 space-y-3">
            {data.openReportList.length === 0 ? (
              <p className="text-sm text-slate-500">No open reports.</p>
            ) : (
              data.openReportList.map((report) => (
                <div
                  key={report.id}
                  className="rounded-xl border border-slate-200 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-800">
                      {report.targetLabel}
                    </p>
                    <Badge tone="amber">Open</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {report.reason}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between p-5">
            <h2 className="text-base font-bold text-slate-950">
              Creator verification queue
            </h2>
            <Link
              to="/admin/creators"
              className="text-sm font-semibold text-purple-700"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Creator</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Applied</th>
                </tr>
              </thead>
              <tbody>
                {data.pendingCreatorList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-6 text-center text-sm text-slate-500"
                    >
                      Nothing pending.
                    </td>
                  </tr>
                ) : (
                  data.pendingCreatorList.map((creator) => (
                    <tr
                      key={creator.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-800">
                          {creator.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          @{creator.username}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {creator.category}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatDate(creator.joinedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between p-5">
            <h2 className="text-base font-bold text-slate-950">
              Recent transactions
            </h2>
            <Link
              to="/admin/transactions"
              className="text-sm font-semibold text-purple-700"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Creator</th>
                  <th className="px-5 py-3 font-semibold">Gross</th>
                  <th className="px-5 py-3 font-semibold">Fee</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-6 text-center text-sm text-slate-500"
                    >
                      No transactions yet.
                    </td>
                  </tr>
                ) : (
                  data.recentTransactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-800">
                          {transaction.creatorName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(transaction.date)}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatCurrency(
                          transaction.grossAmount,
                          data.currency
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatCurrency(
                          transaction.platformFee,
                          data.currency
                        )}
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
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}