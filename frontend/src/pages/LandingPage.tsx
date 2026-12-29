import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const L = "/landing";

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creatorCount, setCreatorCount] = useState<number | null>(null);

  useEffect(() => {
    if (user) navigate(user.role === "CREATOR" ? "/creator/dashboard" : "/feed", { replace: true });
  }, [user, navigate]);

  // live "X creators" stat (safe: falls back to a static number)
  useEffect(() => {
    fetch("http://localhost:5000/api/creators")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setCreatorCount(Array.isArray(d) ? d.length : null))
      .catch(() => setCreatorCount(null));
  }, []);

 const featured = [
  { img: `${L}/creator1.jpeg`, name: "Aarav Creates", tag: "Design", bio: "Practical tutorials and creative experiments." },
  { img: `${L}/creator2.jpeg`, name: "Maya Music", tag: "Music", bio: "Original songs, stems and production notes." },
  { img: `${L}/creator3.jpeg`, name: "Rohan Tech", tag: "Tech", bio: "Architecture notes and coding walkthroughs." },
];
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* ── Nav ── */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
          <div className="flex items-center gap-2">
            <img src={`${L}/logo-white.svg`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} className="h-7 w-7" />
            <span className="text-xl font-extrabold tracking-tight text-white">CraftFund</span>
          </div>
          <nav className="flex items-center gap-5 text-sm font-medium text-white/90">
            <Link to="/explore" className="hover:text-white">Explore</Link>
            <Link to="/login" className="hidden hover:text-white sm:block">Log in</Link>
            <Link to="/signup" className="rounded-xl bg-white px-4 py-2 font-semibold text-purple-700 hover:bg-purple-50">Get Started</Link>
          </nav>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden">
        <img src={`${L}/hero.jpeg`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-purple-800/85 via-purple-900/80 to-slate-950/85" />
        <div className="mx-auto max-w-7xl px-4 py-32 text-center sm:py-40">
          <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur">
            Where creator communities thrive
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-tight text-white sm:text-6xl">
            Support the creators you love. Get the content you can't find anywhere else.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-purple-100">
            Join memberships, unlock exclusive posts and behind-the-scenes drops, and power the people making the things you care about.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link to="/signup" className="rounded-xl bg-white px-8 py-4 font-semibold text-purple-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-purple-50">Start supporting</Link>
            <Link to="/explore" className="rounded-xl border-2 border-white/70 px-8 py-4 font-semibold text-white transition hover:bg-white/10">Become a creator</Link>
          </div>
          <p className="mt-6 text-sm text-purple-200">
            {creatorCount !== null ? `${creatorCount}+ creators` : "Hundreds of creators"} · one flat 5% platform fee · cancel anytime
          </p>
        </div>
      </section>

      {/* ── Featured creators ── */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Meet a few of our creators</h2>
          <p className="mt-2 text-slate-500">From tutorials to tracks to tech deep-dives.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((c) => (
            <Link key={c.name} to="/explore" className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-48 overflow-hidden bg-gradient-to-br from-purple-200 to-purple-400">
                <img src={c.img} alt={c.name} onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-purple-700">{c.tag}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">{c.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{c.bio}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-purple-700 group-hover:underline">View profile →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold sm:text-4xl">How CraftFund works</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              ["1", "🔎", "Discover creators", "Browse verified creators by category and read their public posts."],
              ["2", "🛒", "Pick your tiers", "Add one or more memberships to your cart — mix and match creators."],
              ["3", "⚡", "Pay once, unlock instantly", "Checkout via Khalti and your member-only feed updates right away."],
            ].map(([n, icon, t, d]) => (
              <div key={n} className="rounded-2xl bg-white p-8 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{icon}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">{n}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold">{t}</h3>
                <p className="mt-2 text-slate-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Built for both sides (uses how1 / how2) ── */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">For creators</h2>
            <p className="mt-4 text-slate-600">Publish posts, set your own tiers, and keep 95% of what you earn. Your community lives in one place — no algorithms, no ads.</p>
            <Link to="/signup" className="mt-6 inline-block rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800">Open your page</Link>
          </div>
          <img src={`${L}/how1.png`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="w-full rounded-2xl object-cover shadow-lg" />
        </div>
        <div className="mt-20 grid items-center gap-12 md:grid-cols-2">
          <img src={`${L}/how2.png`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="w-full rounded-2xl object-cover shadow-lg md:order-1" />
          <div className="md:order-2">
            <h2 className="text-3xl font-bold">For supporters</h2>
            <p className="mt-4 text-slate-600">One cart, one checkout, instant access. Your personalized feed surfaces every new post from the creators you back — public and tier-locked alike.</p>
            <Link to="/explore" className="mt-6 inline-block rounded-xl border-2 border-purple-700 px-6 py-3 font-semibold text-purple-700 hover:bg-purple-50">Find creators</Link>
          </div>
        </div>
      </section>

      {/* ── CTA band (uses hero3) ── */}
      <section className="relative isolate overflow-hidden">
        <img src={`${L}/hero3.png`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-purple-900/85" />
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Ready to build your community?</h2>
          <p className="mx-auto mt-4 max-w-xl text-purple-100">Join CraftFund today and turn your passion into a membership.</p>
          <Link to="/signup" className="mt-8 inline-block rounded-xl bg-white px-8 py-4 font-semibold text-purple-700 hover:bg-purple-50">Get started free</Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 py-10 text-center text-sm text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-4">
          <img src={`${L}/logo-white.svg`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} className="h-6 w-6" />
          <p>© {new Date().getFullYear()} CraftFund — a creator membership platform.</p>
        </div>
      </footer>
    </div>
  );
}