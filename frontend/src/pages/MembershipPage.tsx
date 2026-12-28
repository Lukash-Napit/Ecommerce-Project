import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface Tier {
  id: string;
  name: string;
  price: number;
  benefits: string[];
}

interface CreatorData {
  id: string;
  name: string;
  username: string;
  tiers: Tier[];
}

export default function MembershipPage() {
  const { username } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [creator, setCreator] = useState<CreatorData | null>(null);
  const [selectedTierId, setSelectedTierId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!username) return;
    apiFetch<CreatorData>(`/creators/${username}`)
      .then((data) => {
        setCreator(data);
        const fromQuery = searchParams.get("tier");
        if (fromQuery) {
          setSelectedTierId(fromQuery);
        } else if (data.tiers[0]) {
          setSelectedTierId(data.tiers[0].id);
        }
      })
      .catch((err) => setError(err.message || "Failed to load membership"))
      .finally(() => setLoading(false));
  }, [username, searchParams]);

  if (loading) return <p className="p-10 text-center text-sm text-slate-500">Loading…</p>;
  if (error || !creator) return <p className="p-10 text-center text-sm text-rose-600">{error}</p>;

  const selectedTier =
    creator.tiers.find((t) => t.id === selectedTierId) || creator.tiers[0];

  const platformFee = selectedTier
    ? Math.round(selectedTier.price * 0.05 * 100) / 100
    : 0;
  const total = selectedTier
    ? Math.round((selectedTier.price + platformFee) * 100) / 100
    : 0;

  const handleConfirm = async () => {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/creator/${creator.username}/membership` } } });
      return;
    }

    if (!selectedTier) return;
    setSubmitting(true);
    setError("");

    try {
      await apiFetch("/subscriptions", {
        method: "POST",
        body: JSON.stringify({
          creatorId: creator.id,
          tierId: selectedTier.id,
        }),
      });
      navigate("/supporter/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-950">
        Choose your membership
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Support {creator.name} and unlock exclusive content.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {creator.tiers.map((tier) => {
          const active = tier.id === selectedTier?.id;
          return (
            <div
              key={tier.id}
              onClick={() => setSelectedTierId(tier.id)}
              className={`cursor-pointer rounded-2xl border-2 bg-white p-6 transition ${
                active
                  ? "border-purple-600 shadow-md"
                  : "border-slate-200 hover:border-purple-300"
              }`}
            >
              <h2 className="text-lg font-bold text-slate-900">{tier.name}</h2>
              <p className="mt-1 text-2xl font-bold text-purple-700">
                NPR {tier.price}
                <span className="text-xs font-normal text-slate-500"> / month</span>
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                {tier.benefits.map((b, idx) => (
                  <li key={idx}>✓ {b}</li>
                ))}
              </ul>
              <button
                type="button"
                className={`mt-5 w-full rounded-xl py-2 text-sm font-semibold ${
                  active
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {active ? "Selected" : "Choose"}
              </button>
            </div>
          );
        })}
      </div>

      {selectedTier ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Creator</span>
              <span className="font-semibold">{creator.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Plan</span>
              <span>{selectedTier.name} Membership</span>
            </div>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>NPR {selectedTier.price}</span>
            </div>
            <div className="flex justify-between">
              <span>Platform Fee (5%)</span>
              <span>NPR {platformFee}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-950">
              <span>Total</span>
              <span>NPR {total}</span>
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}

          <button
            onClick={handleConfirm}
            disabled={submitting}
            className="mt-6 w-full rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
          >
            {submitting
              ? "Processing…"
              : user
                ? `Pay NPR ${total}`
                : "Log in to Subscribe"}
          </button>
        </div>
      ) : null}
    </div>
  );
}