import { useEffect, useState } from "react";
import { adminApi } from "../api";
import { formatDate } from "../utils";
import type { PlatformUser, UserRole } from "../types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminUsers() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"ALL" | UserRole>("ALL");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setUsers(await adminApi.getUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleStatus = async (user: PlatformUser) => {
    if (user.role === "ADMIN") return;

    try {
      const updated = await adminApi.updateUserStatus(
        user.id,
        user.status === "Active" ? "Suspended" : "Active"
      );
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && users.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  const filteredUsers = users.filter((user) => {
    const matchesQuery = `${user.name} ${user.email} ${user.username}`
      .toLowerCase()
      .includes(query.toLowerCase());

    return matchesQuery && (role === "ALL" || user.role === role);
  });

  return (
    <>
      <PageHeader
        title="Users"
        description="Search and manage supporter, creator and admin accounts."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, username or email"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />

          <select
            value={role}
            onChange={(event) =>
              setRole(event.target.value as "ALL" | UserRole)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-purple-500"
          >
            <option value="ALL">All roles</option>
            <option value="SUPPORTER">Supporters</option>
            <option value="CREATOR">Creators</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState message="No users match your filters." />
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {user.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            @{user.username} · {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3">
                      <Badge
                        tone={
                          user.role === "ADMIN"
                            ? "purple"
                            : user.role === "CREATOR"
                              ? "blue"
                              : "slate"
                        }
                      >
                        {user.role}
                      </Badge>
                    </td>

                    <td className="px-5 py-3">
                      <Badge tone={user.status === "Active" ? "green" : "red"}>
                        {user.status}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(user.joinedAt)}
                    </td>

                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={user.role === "ADMIN"}
                        onClick={() => void toggleStatus(user)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {user.status === "Active" ? "Suspend" : "Activate"}
                      </button>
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