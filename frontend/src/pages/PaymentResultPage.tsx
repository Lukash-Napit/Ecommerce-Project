import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { useCart } from "../context/CartContext";

type VerificationResult = {
  status: string;
  successful: boolean;
  subscriptionCount?: number;
};

export default function PaymentResultPage() {
  const { removeFromCart } = useCart();
  const [searchParams] = useSearchParams();
  const pidx = searchParams.get("pidx");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    if (!pidx) {
      setError("Khalti did not return a payment identifier, so this payment cannot be verified.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    apiFetch<VerificationResult>(`/payments/verify?pidx=${encodeURIComponent(pidx)}`)
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Payment verification failed");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pidx, retry]);

  useEffect(() => {
    if (!result?.successful) return;
    try {
      const tierIds: unknown = JSON.parse(sessionStorage.getItem("craftfund_checkout_tier_ids") || "[]");
      if (Array.isArray(tierIds)) tierIds.forEach((tierId) => {
        if (typeof tierId === "string") removeFromCart(tierId);
      });
      sessionStorage.removeItem("craftfund_checkout_tier_ids");
    } catch {
      sessionStorage.removeItem("craftfund_checkout_tier_ids");
    }
  }, [result, removeFromCart]);

  const title = loading
    ? "Checking your payment"
    : result?.successful
      ? result.subscriptionCount === 1 ? "Membership activated" : "Memberships activated"
      : result?.status === "Pending"
        ? "Payment is still pending"
        : result?.status === "Cancelled"
          ? "Payment cancelled"
          : result?.status === "Expired"
            ? "Payment link expired"
            : result?.status === "Refunded"
              ? "Payment refunded"
              : error
                ? "Could not verify payment"
                : "Payment not completed";

  const message = loading
    ? "We are confirming the transaction directly with Khalti. Keep this page open."
    : result?.successful
      ? result.subscriptionCount === 1
        ? "Your membership is active for one month. It will not renew automatically."
        : "Your memberships are active for one month. They will not renew automatically."
      : result?.status === "Pending"
        ? "Khalti has not confirmed this payment yet. No membership access has been granted."
        : result?.status === "Cancelled"
          ? "No membership access was granted. You can return to the creator and try again."
          : result?.status === "Expired"
            ? "This Khalti payment link expired before the payment completed."
            : error || "Khalti did not confirm a completed payment. No membership access was granted.";

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 py-12">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-purple-700">Khalti payment</p>
        <h1 className="mt-3 text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
        {result?.status === "Pending" || error ? (
          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            disabled={loading || !pidx}
            className="mt-6 rounded-xl border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-700 disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check again"}
          </button>
        ) : null}
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/supporter/memberships" className="rounded-xl bg-purple-700 px-4 py-2 text-sm font-semibold text-white">
            View memberships
          </Link>
          <Link to="/explore" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
            Explore creators
          </Link>
        </div>
      </section>
    </main>
  );
}
