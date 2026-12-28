import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "../lib/api";

interface Tier {
  id: string;
  name: string;
  price: number;
  benefits: string[];
  isActive: boolean;
}

export default function CreatorMemberships() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [benefits, setBenefits] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    apiFetch<Tier[]>("/creator/tiers").then(setTiers).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      await apiFetch("/creator/tiers", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          price: Number(price),
          benefits: benefits
            .split("\n")
            .map((b) => b.trim())
            .filter(Boolean),
        }),
      });
      setName("");
      setPrice("");
      setBenefits("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add tier");
    }
  };

  const toggleActive = async (tier: Tier) => {
    await apiFetch(`/creator/tiers/${tier.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !tier.isActive }),
    });
    load();
  };

  const removeTier = async (id: string) => {
    if (!window.confirm("Delete this membership tier?")) return;
    await apiFetch(`/creator/tiers/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Membership Tiers</h1>
      <p className="mt-1 text-sm text-slate-500">
        Create tiers that supporters can subscribe to.
      </p>

      <form
        onSubmit={handleAdd}
        className="mt-6 max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Tier name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Basic / Pro / Premium"
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Price (NPR / month)</label>
          <input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Benefits (one per line)
          </label>
          <textarea
            value={benefits}
            onChange={(e) => setBenefits(e.target.value)}
            rows={4}
            placeholder={"Access to member posts\nExclusive videos"}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
        </div>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <button
          type="submit"
          className="rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
        >
          Add Tier
        </button>
      </form>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {tiers.map((tier) => (
          <div key={tier.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{tier.name}</h3>
              <span className="font-semibold text-purple-700">NPR {tier.price}/mo</span>
            </div>
            <ul className="mt-3 space-y-1 text-xs text-slate-600">
              {tier.benefits.map((b, i) => (
                <li key={i}>✓ {b}</li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => toggleActive(tier)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                {tier.isActive ? "Hide" : "Activate"}
              </button>
              <button
                onClick={() => removeTier(tier.id)}
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}