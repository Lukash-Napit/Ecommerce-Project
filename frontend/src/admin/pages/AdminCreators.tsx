import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { formatDate } from "../utils";
import type {
  AdminCreator,
  CreatorVerificationStatus,
} from "../types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminCreators() {
  const [creators, setCreators] = useState<AdminCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"ALL" | CreatorVerificationStatus>("ALL");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setCreators(await adminApi.getCreators());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load creators.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const changeStatus = async (
    creatorId: string,
    status: CreatorVerificationStatus
  ) => {
    try {
      const updated = await adminApi.updateCreatorStatus(creatorId, status);
      setCreators((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && creators.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  const filteredCreators = creators.filter(
    (creator) => filter === "ALL" || creator.status === filter
  );

  return (
    <>
      <PageHeader
        title="Creators"
        description="Verify creator applications and manage creator status."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        {(["ALL", "Pending", "Verified", "Rejected"] as const).map((status) => (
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

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Creator</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Followers</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Applied</th>
                <th className="px-5 py-3 text-right font-semibold">
                  Verification
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredCreators.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState message="No creators in this queue." />
                  </td>
                </tr>
              ) : (
                filteredCreators.map((creator) => (
                  <tr key={creator.id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800">
                        {creator.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        @{creator.username} · {creator.email}
                      </p>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {creator.category}
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {creator.followers.toLocaleString()}
                    </td>

                    <td className="px-5 py-3">
                      <Badge
                        tone={
                          creator.status === "Verified"
                            ? "green"
                            : creator.status === "Pending"
                              ? "amber"
                              : "red"
                        }
                      >
                        {creator.status}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(creator.joinedAt)}
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        {creator.status !== "Verified" ? (
                          <button
                            type="button"
                            onClick={() =>
                              void changeStatus(creator.id, "Verified")
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Verify
                          </button>
                        ) : null}

                        {creator.status !== "Rejected" ? (
                          <button
                            type="button"
                            onClick={() =>
                              void changeStatus(creator.id, "Rejected")
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}