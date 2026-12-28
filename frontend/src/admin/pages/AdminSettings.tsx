import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { adminApi } from "../api";
import type { PlatformSettings } from "../types";
import {
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminSettings() {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setSettings(await adminApi.getSettings());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!settings) return;

    if (
      Number.isNaN(settings.platformFeePercent) ||
      settings.platformFeePercent < 0 ||
      settings.platformFeePercent > 100
    ) {
      setError("Platform fee must be between 0 and 100.");
      return;
    }

    try {
      const updated = await adminApi.saveSettings(settings);
      setSettings(updated);
      setSaved(true);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && !settings) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }
  if (!settings) return null;

  return (
    <>
      <PageHeader
        title="Platform settings"
        description="Control fees, payouts, support details and maintenance mode."
      />

      <Card className="max-w-3xl p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="platform-fee"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Platform fee (%)
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <input
                id="platform-fee"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={settings.platformFeePercent}
                onChange={(event) => {
                  setSaved(false);
                  setSettings({
                    ...settings,
                    platformFeePercent: Number(event.target.value),
                  });
                }}
                className="w-40 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
              <button
                type="button"
                onClick={() => {
                  setSaved(false);
                  setSettings({ ...settings, platformFeePercent: 5 });
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset to 5%
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              This fee is applied to successful membership payments in the
              Transactions screen.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="currency"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Currency
              </label>
              <select
                id="currency"
                value={settings.currency}
                onChange={(event) => {
                  setSaved(false);
                  setSettings({
                    ...settings,
                    currency: event.target
                      .value as PlatformSettings["currency"],
                  });
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-500"
              >
                <option value="NPR">NPR — Nepalese rupee</option>
                <option value="USD">USD — US dollar</option>
                <option value="INR">INR — Indian rupee</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="payout-schedule"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Payout schedule
              </label>
              <select
                id="payout-schedule"
                value={settings.payoutSchedule}
                onChange={(event) => {
                  setSaved(false);
                  setSettings({
                    ...settings,
                    payoutSchedule: event.target
                      .value as PlatformSettings["payoutSchedule"],
                  });
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-500"
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="support-email"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Support email
            </label>
            <input
              id="support-email"
              type="email"
              value={settings.supportEmail}
              onChange={(event) => {
                setSaved(false);
                setSettings({
                  ...settings,
                  supportEmail: event.target.value,
                });
              }}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(event) => {
                setSaved(false);
                setSettings({
                  ...settings,
                  maintenanceMode: event.target.checked,
                });
              }}
              className="mt-1 h-4 w-4 accent-purple-700"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-800">
                Maintenance mode
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                When enabled, public creator pages should show a maintenance
                notice. Your frontend can read this flag from platform settings.
              </span>
            </span>
          </label>

          {error ? (
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}

          {saved ? (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Settings saved. Transaction fee calculations will use the new
              value.
            </p>
          ) : null}

          <button
            type="submit"
            className="rounded-xl bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
          >
            Save settings
          </button>
        </form>
      </Card>
    </>
  );
}