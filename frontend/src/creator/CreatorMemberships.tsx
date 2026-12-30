import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface Tier { id: string; name: string; price: number; benefits?: string[]; isActive: boolean; }

export default function CreatorMemberships() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [benefits, setBenefits] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => apiFetch<Tier[]>("/creator/tiers").then(setTiers).catch(() => setTiers([]));
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    try {
      await apiFetch("/creator/tiers", { method: "POST", body: JSON.stringify({ name, price: Number(price), benefits: benefits.split("\n").map((s) => s.trim()).filter(Boolean) }) });
      setName(""); setPrice(""); setBenefits(""); load();
    } catch (err) { setMsg(err instanceof Error ? err.message : "Failed to add tier"); }
  };

  const toggle = async (t: Tier) => {
    try { await apiFetch(`/creator/tiers/${t.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !t.isActive }) }); load(); } catch (e) { setMsg(String((e as any).message)); }
  };
  const del = async (t: Tier) => {
    if (!confirm(`Delete "${t.name}"?`)) return; setMsg("");
    try { await apiFetch(`/creator/tiers/${t.id}`, { method: "DELETE" }); load(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Failed to delete"); }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-950">Membership Tiers</h1>
      {msg && <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{msg}</div>}
      <form onSubmit={add} className="mt-6 rounded-2xl bg-white p-6 shadow-sm space-y-3">
        <div><label className="mb-1 block text-sm font-medium">Tier name</label><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Basic / Pro / Premium" className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Price (NPR / month)</label><input required type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Benefits (one per line)</label><textarea rows={3} value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder={"Access to member posts\nExclusive videos"} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <button type="submit" className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700">Add Tier</button>
      </form>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {tiers.map((t) => (
          <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <h3 className="font-bold text-slate-900">{t.name}</h3>
              <span className="text-sm font-semibold text-purple-700">NPR {Number(t.price).toFixed(0)}/mo</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">{(t.benefits ?? []).map((b, i) => <li key={i}>✓ {b}</li>)}</ul>
            <div className="mt-4 flex gap-2">
              <button onClick={() => toggle(t)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">{t.isActive ? "Hide" : "Activate"}</button>
              <button onClick={() => del(t)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}