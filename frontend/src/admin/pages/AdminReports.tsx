import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { formatDate } from "../utils";
import type { Report, ReportStatus } from "../types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"ALL" | ReportStatus>("ALL");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setReports(await adminApi.getReports());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const changeStatus = async (reportId: string, status: ReportStatus) => {
    try {
      const updated = await adminApi.updateReportStatus(reportId, status);
      setReports((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && reports.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  const filteredReports = reports.filter(
    (report) => filter === "ALL" || report.status === filter
  );

  return (
    <>
      <PageHeader
        title="Reports"
        description="Review user-submitted reports for posts, creators and accounts."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        {(["ALL", "Open", "Resolved", "Dismissed"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              filter === status
                ? "bg-purple-700 text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {status === "ALL" ? "All" : status}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <Card>
            <EmptyState message="No reports in this view." />
          </Card>
        ) : (
          filteredReports.map((report) => (
            <Card key={report.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="slate">{report.targetType}</Badge>
                    <Badge
                      tone={
                        report.status === "Open"
                          ? "amber"
                          : report.status === "Resolved"
                            ? "green"
                            : "slate"
                      }
                    >
                      {report.status}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      {formatDate(report.createdAt)}
                    </span>
                  </div>

                  <h3 className="mt-2 font-bold text-slate-900">
                    {report.targetLabel}
                  </h3>

                  <p className="mt-1 max-w-2xl text-sm text-slate-500">
                    {report.reason}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Reported by @{report.reportedBy} · Target ID {report.targetId}
                  </p>
                </div>

                {report.status === "Open" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void changeStatus(report.id, "Resolved")}
                      className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Resolve
                    </button>

                    <button
                      type="button"
                      onClick={() => void changeStatus(report.id, "Dismissed")}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))
        )}
      </div>
    </>
  );
}