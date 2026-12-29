import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { useCart } from "../context/CartContext";

interface Tier {
  id: string;
  name: string;
  price: number;
  benefits: string[];
}

interface Post {
  id: string;
  title: string;
  excerpt: string;
  content: string | null;
  access: string;
  locked: boolean;
  createdAt: string;
}

interface CreatorData {
  id: string;
  name: string;
  username: string;
  category: string;
  bio: string;
  location: string;
  website: string;
  avatarUrl: string;
  followers: number;
  isSubscribed: boolean;
  tiers: Tier[];
  posts: Post[];
}

export default function CreatorProfilePage() {
  const { username } = useParams();
  const { addToCart, isInCart } = useCart();
  const [creator, setCreator] = useState<CreatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    apiFetch<CreatorData>(`/creators/${username}`)
      .then(setCreator)
      .catch((err) => setError(err.message || "Creator not found"))
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return <p className="p-10 text-center text-sm text-slate-500">Loading profile…</p>;
  }
  if (error || !creator) {
    return <p className="p-10 text-center text-sm text-rose-600">{error}</p>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-5">
        <img
          src={
            creator.avatarUrl ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}`
          }
          alt={creator.name}
          className="h-24 w-24 rounded-full object-cover"
        />
        <div>
          <h1 className="text-3xl font-bold text-slate-950">{creator.name}</h1>
          <p className="text-slate-500">@{creator.username}</p>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">{creator.bio}</p>
          <p className="mt-1 text-xs text-slate-400">
            {creator.location} {creator.website ? `· ${creator.website}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="text-xl font-bold text-slate-950">Latest Posts</h2>
          <div className="mt-4 space-y-4">
            {creator.posts.length === 0 ? (
              <p className="text-sm text-slate-500">No published posts yet.</p>
            ) : (
              creator.posts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{post.title}</h3>
                    {post.locked ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        LOCKED · {post.access} members
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {post.access}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {post.locked ? post.excerpt : post.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-950">Membership Tiers</h2>
          {cartMessage ? <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{cartMessage} <Link to="/cart" className="font-semibold underline">View cart</Link></p> : null}
          {creator.isSubscribed ? (
            <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              You are an active supporter of {creator.name}.
            </p>
          ) : null}
          <div className="mt-4 space-y-4">
            {creator.tiers.map((tier) => (
              <div key={tier.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">{tier.name}</h3>
                  <span className="text-sm font-semibold text-purple-700">
                    NPR {tier.price} / mo
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  {tier.benefits.map((b, idx) => (
                    <li key={idx}>✓ {b}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    addToCart({ id: tier.id, name: tier.name, price: Number(tier.price), creatorName: creator.name, creatorId: creator.id });
                    setCartMessage(`${tier.name} membership ${isInCart(tier.id) ? "is already" : "added"} in your cart.`);
                  }}
                  className="mt-3 block w-full rounded-xl bg-purple-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-purple-700"
                >
                  {isInCart(tier.id) ? "Added to Cart" : "Add to Cart"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
