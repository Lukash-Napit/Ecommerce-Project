import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../lib/api";

interface Creator {
  id: string;
  userId: string;
  name: string;
  username: string;
  bio: string;
  avatarUrl: string;
}

interface Tier {
  id: string;
  name: string;
  price: number;
  description: string;
  benefits: string[];
}

export default function MembershipPage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [creator, setCreator] = useState<Creator | null>(null);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingTierId, setPendingTierId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const creatorObj = await apiFetch<Creator>(`/creators/${username}`);
        setCreator(creatorObj);

        const tiersData = await apiFetch<{ data: Tier[] }>(`/creators/${creatorObj.id}/tiers`);
        setTiers(Array.isArray(tiersData.data) ? tiersData.data : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load memberships");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [username]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading...</div>;
  }

  if (!creator) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Creator not found</h1>
          <Link to="/explore" className="mt-4 inline-block text-purple-700 hover:underline">Back to Explore</Link>
        </div>
      </div>
    );
  }

  const isOwnProfile = user?.id === creator.userId;

  const beginPayment = async (tierId: string) => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setPendingTierId(tierId);
    setError("");
    try {
      const result = await apiFetch<{ paymentUrl: string }>("/payments/initialize", {
        method: "POST",
        body: JSON.stringify({ tierId }),
      });
      window.location.assign(result.paymentUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start payment");
      setPendingTierId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto max-w-5xl px-4">
        {/* Creator Header */}
        <div className="mb-8 flex items-center gap-4 rounded-2xl bg-white p-6 shadow-sm">
          <img
            src={creator.avatarUrl || "/avatars/avatar-1.png"}
            alt={creator.name}
            className="h-16 w-16 rounded-full object-cover"
          />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{creator.name}</h1>
            <p className="text-slate-500">@{creator.username}</p>
            <p className="mt-1 text-sm text-slate-600">{creator.bio}</p>
          </div>
        </div>

        {/* Tiers Grid */}
        <h2 className="mb-6 text-xl font-bold text-slate-900">Choose a Membership</h2>
        <p className="mb-5 text-sm text-slate-600">One-time payment. Membership access lasts one month and does not renew automatically.</p>
        {error ? <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p> : null}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier) => {
            const busy = Boolean(pendingTierId);
            const disabled = busy || isOwnProfile;
            return (
              <div key={tier.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">{tier.name}</h3>
                <p className="mt-2 text-3xl font-bold text-purple-700">
                  Rs. {Number(tier.price).toFixed(2)}
                  <span className="text-sm font-normal text-slate-500">/ one month</span>
                </p>
                {tier.description && (
                  <p className="mt-2 text-sm text-slate-600">{tier.description}</p>
                )}

                <ul className="mt-4 flex-1 space-y-2">
                  {tier.benefits?.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="text-green-500">✓</span>
                      {benefit}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => void beginPayment(tier.id)}
                  disabled={disabled}
                  className="mt-6 w-full rounded-xl bg-purple-700 px-4 py-3 font-semibold text-white hover:bg-purple-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                >
                  {isOwnProfile ? "Your Own Tier" : pendingTierId === tier.id ? "Opening Khalti…" : "Continue to Khalti"}
                </button>
              </div>
            );
          })}
        </div>

        {tiers.length === 0 && (
          <p className="text-center text-slate-500 py-12">No membership tiers available yet.</p>
        )}
      </div>
    </div>
  );
}
