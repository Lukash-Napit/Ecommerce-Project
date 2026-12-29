import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

interface Creator {
  id: string;
  displayName: string;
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
  const { token, user } = useAuth();
  const { addToCart, isInCart } = useCart();
  const [creator, setCreator] = useState<Creator | null>(null);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const creatorRes = await fetch(`http://localhost:5000/api/creators/${username}`);
        if (!creatorRes.ok) {
          console.error("Creator fetch failed:", creatorRes.status);
          setLoading(false);
          return;
        }
        const creatorData = await creatorRes.json();
        const creatorObj = creatorData.data || creatorData;
        setCreator(creatorObj);

        const tiersRes = await fetch(`http://localhost:5000/api/creators/${creatorObj.id}/tiers`);
        if (tiersRes.ok) {
          const tiersData = await tiersRes.json();
          const tiersList = tiersData.data || tiersData;
          setTiers(Array.isArray(tiersList) ? tiersList : []);
        }
      } catch (err) {
        console.error("Failed to load membership page:", err);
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

  const isOwnProfile = user?.id === creator.id;

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="mx-auto max-w-5xl px-4">
        {/* Creator Header */}
        <div className="mb-8 flex items-center gap-4 rounded-2xl bg-white p-6 shadow-sm">
          <img
            src={creator.avatarUrl || "/avatars/avatar-1.png"}
            alt={creator.displayName}
            className="h-16 w-16 rounded-full object-cover"
          />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{creator.displayName}</h1>
            <p className="text-slate-500">@{creator.username}</p>
            <p className="mt-1 text-sm text-slate-600">{creator.bio}</p>
          </div>
        </div>

        {/* Tiers Grid */}
        <h2 className="mb-6 text-xl font-bold text-slate-900">Choose a Membership</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier) => {
            const inCart = isInCart(tier.id);
            const disabled = inCart || isOwnProfile;
            return (
              <div key={tier.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">{tier.name}</h3>
                <p className="mt-2 text-3xl font-bold text-purple-700">
                  Rs. {Number(tier.price).toFixed(2)}
                  <span className="text-sm font-normal text-slate-500">/month</span>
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
                  onClick={() =>
                    addToCart({
                      id: tier.id,
                      name: tier.name,
                      price: Number(tier.price),
                      creatorName: creator.displayName,
                      creatorId: creator.id,
                    })
                  }
                  disabled={disabled}
                  className="mt-6 w-full rounded-xl bg-purple-700 px-4 py-3 font-semibold text-white hover:bg-purple-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                >
                  {isOwnProfile ? "Your Own Tier" : inCart ? "Added to Cart" : "Add to Cart"}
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