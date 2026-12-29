import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const AVATARS = Array.from({ length: 10 }, (_, i) => `/avatars/avatar-${i + 1}.png`);

export default function CreatorSettings() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("http://localhost:5000/api/creator/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setDisplayName(data.displayName || "");
          setBio(data.bio || "");
          setCategory(data.category || "");
          setLocation(data.location || "");
          setWebsite(data.website || "");
          setSelectedAvatar(data.avatarUrl || AVATARS[0]);
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      }
    }
    loadProfile();
  }, [token]);

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("http://localhost:5000/api/creator/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName,
          bio,
          category,
          location,
          website,
          avatarUrl: selectedAvatar,
        }),
      });
      if (res.ok) {
        setMessage("Profile updated successfully!");
        setTimeout(() => navigate("/creator/dashboard"), 1500);
      } else {
        const data = await res.json();
        setMessage(`Error: ${data.message}`);
      }
    } catch (err) {
      setMessage("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Creator Settings</h1>

        {message && (
          <div className={`mb-4 rounded-xl p-4 ${message.includes("Error") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
            {message}
          </div>
        )}

        <div className="space-y-6 rounded-2xl bg-white p-8 shadow-sm">
          {/* Avatar Picker */}
          <div>
            <label className="mb-3 block font-medium text-slate-700">Choose Profile Picture</label>
            <div className="grid grid-cols-5 gap-3">
              {AVATARS.map((avatar) => (
                <button
                  key={avatar}
                  onClick={() => setSelectedAvatar(avatar)}
                  className={`rounded-xl border-2 p-1 transition-all ${
                    selectedAvatar === avatar ? "border-purple-700 ring-2 ring-purple-300" : "border-slate-200 hover:border-purple-300"
                  }`}
                >
                  <img src={avatar} alt="Avatar option" className="h-16 w-16 rounded-lg object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Display Name</label>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Bio</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Category</label>
            <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Location</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>

          <div>
            <label className="mb-2 block font-medium text-slate-700">Website</label>
            <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>

          <button onClick={handleSave} disabled={saving} className="w-full rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-50">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}