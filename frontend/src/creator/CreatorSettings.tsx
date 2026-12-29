import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "../lib/api";

const AVATARS = Array.from({ length: 10 }, (_, i) => `/avatars/avatar-${i + 1}.png`);
const isStock = (u: string) => AVATARS.includes(u);

export default function CreatorSettings() {
  const [displayName, setDisplayName] = useState("");
  const [category, setCategory] = useState("Design");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(AVATARS[0]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<any>("/creator/profile").then((p) => {
      setDisplayName(p.displayName ?? "");
      setCategory(p.category ?? "Design");
      setBio(p.bio ?? "");
      setLocation(p.location ?? "");
      setWebsite(p.website ?? "");
      const a = p.avatarUrl ?? "";
      setAvatarUrl(isStock(a) ? a : AVATARS[0]); // backend already normalizes; this is a safety net
    });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await apiFetch("/creator/profile", {
      method: "PATCH",
      body: JSON.stringify({ displayName, category, bio, location, website, avatarUrl }),
    });
    setSaved(true);
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-950">Creator Profile Settings</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium">Profile Picture</label>
          <div className="flex items-center gap-4">
            <img src={avatarUrl} alt="preview" className="h-16 w-16 rounded-full object-cover ring-2 ring-purple-200" />
            <div className="grid grid-cols-5 gap-2">
              {AVATARS.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => setAvatarUrl(a)}
                  className={`rounded-lg p-0.5 transition ${avatarUrl === a ? "ring-2 ring-purple-600" : "ring-1 ring-slate-200 hover:ring-purple-300"}`}
                >
                  <img src={a} alt="" className="h-10 w-10 rounded-md object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div><label className="mb-1 block text-sm font-medium">Display Name</label><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Category</label><input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Bio</label><textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Location</label><input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium">Website</label><input value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm" /></div>

        {saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Profile updated.</p>}

        <button type="submit" className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700">Save Profile</button>
      </form>
    </div>
  );
}