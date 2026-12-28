import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";

interface Category {
  id: string;
  name: string;
}

interface CreatorCard {
  id: string;
  name: string;
  username: string;
  category: string;
  bio: string;
  avatarUrl: string;
  startingPrice: number;
}

export default function ExplorePage() {
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [creators, setCreators] = useState<CreatorCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Category[]>("/categories")
      .then((data) => setCategories(["All", ...data.map((c) => c.name)]))
      .catch(() => setCategories(["All"]));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== "All") params.set("category", selectedCategory);
    if (search.trim()) params.set("search", search.trim());

    apiFetch<CreatorCard[]>(`/creators?${params.toString()}`)
      .then(setCreators)
      .catch(() => setCreators([]))
      .finally(() => setLoading(false));
  }, [selectedCategory, search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-slate-950">
          Discover Amazing Creators
        </h1>
        <p className="mt-2 text-slate-500">
          Find creators, explore their work and support their journey.
        </p>
      </div>

      <div className="mx-auto mt-8 max-w-xl">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search creators by name or username..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-purple-500"
        />
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              selectedCategory === cat
                ? "bg-purple-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-12 text-center text-sm text-slate-500">
          Loading creators…
        </p>
      ) : creators.length === 0 ? (
        <p className="mt-12 text-center text-sm text-slate-500">
          No creators found.
        </p>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => (
            <div
              key={creator.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <img
                src={
                  creator.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name)}`
                }
                alt={creator.name}
                className="h-16 w-16 rounded-full object-cover"
              />
              <h3 className="mt-4 text-lg font-bold text-slate-950">
                {creator.name}
              </h3>
              <p className="text-sm text-slate-500">@{creator.username}</p>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                {creator.bio || "Short bio or tagline about the creator."}
              </p>
              <p className="mt-3 text-sm font-medium text-purple-600">
                {creator.category}
              </p>
              <p className="mt-2 font-semibold text-slate-900">
                NPR {creator.startingPrice} / month
              </p>
              <Link
                to={`/creator/${creator.username}`}
                className="mt-4 inline-block rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700"
              >
                View Profile
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}