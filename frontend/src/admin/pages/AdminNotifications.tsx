import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { adminApi } from "../api";
import { formatDate } from "../utils";
import type { AdminNotification } from "../types";
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] =
    useState<AdminNotification["audience"]>("All");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setNotifications(await adminApi.getNotifications());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();

    if (!title.trim() || !message.trim()) return;

    try {
      const created = await adminApi.sendNotification({
        title: title.trim(),
        message: message.trim(),
        audience,
      });

      setNotifications((prev) => [created, ...prev]);
      setTitle("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && notifications.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Send platform announcements to supporters, creators or everyone."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-950">
            Compose notification
          </h2>

          <form onSubmit={handleSend} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="notification-title"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Title
              </label>
              <input
                id="notification-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="notification-audience"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Audience
              </label>
              <select
                id="notification-audience"
                value={audience}
                onChange={(event) =>
                  setAudience(
                    event.target.value as AdminNotification["audience"]
                  )
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-500"
              >
                <option value="All">Everyone</option>
                <option value="Supporters">Supporters</option>
                <option value="Creators">Creators</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="notification-message"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Message
              </label>
              <textarea
                id="notification-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
            >
              Send notification
            </button>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-950">
              Sent notifications
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {notifications.map((notification) => (
              <div key={notification.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">
                    {notification.title}
                  </h3>
                  <Badge tone="purple">{notification.audience}</Badge>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  {notification.message}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {formatDate(notification.sentAt)} · {notification.sentBy}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}