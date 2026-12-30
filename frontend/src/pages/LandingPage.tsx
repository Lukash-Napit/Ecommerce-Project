import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../lib/api";

const L = "/landing";

/* ── Scroll fade-in wrapper ── */
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}
function FadeInSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { ref, visible } = useFadeIn();
  return (
    <div ref={ref} className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}>
      {children}
    </div>
  );
}

/* ── Patreon-style crossfade slideshow ── */
const SLIDES = [
  { img: `${L}/slide1.jpeg`, title: "Discover creators", text: "Browse verified creators by category and read their public posts." },
  { img: `${L}/slide2.jpeg`, title: "Pick your tiers", text: "Add one or more memberships to your cart — mix and match creators." },
  { img: `${L}/slide3.jpeg`, title: "Pay once, unlock instantly", text: "Checkout via Khalti and your member-only feed updates right away." },
];

function Slideshow() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, [paused]);

  const go = (n: number) => setIdx((n + SLIDES.length) % SLIDES.length);

  return (
    <div
      className="relative w-full overflow-hidden bg-slate-900 shadow-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="region"
      aria-label="How CraftFund works"
    >
      <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
        {SLIDES.map((s, i) => (
          <div
            key={s.img}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${i === idx ? "opacity-100" : "opacity-0"}`}
            aria-hidden={i !== idx}
          >
            <img
              src={s.img}
              alt={s.title}
              loading={i === 0 ? "eager" : "lazy"}
              onError={(e) => { (e.target as HTMLImageElement).style.opacity = "0"; }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 p-6 sm:p-10">
              <span className="mb-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur">
                Step {i + 1}
              </span>
              <h3 className="text-2xl font-bold text-white sm:text-3xl">{s.title}</h3>
              <p className="mt-2 max-w-xl text-sm text-white/85 sm:text-base">{s.text}</p>
            </div>
          </div>
        ))}
      </div>

      <button onClick={() => go(idx - 1)} aria-label="Previous"
        className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60">
        ‹
      </button>
      <button onClick={() => go(idx + 1)} aria-label="Next"
        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60">
        ›
      </button>

      <div className="absolute bottom-4 right-6 flex gap-2">
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`}
            className={`h-2.5 rounded-full transition-all ${i === idx ? "w-7 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />
        ))}
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creatorCount, setCreatorCount] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  useEffect(() => {
    if (user) navigate(user.role === "CREATOR" ? "/creator/dashboard" : "/feed", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    fetch(`${API_BASE}/creators`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setCreatorCount(Array.isArray(d) ? d.length : null))
      .catch(() => setCreatorCount(null));
  }, []);

  // static featured trio (uses creator1/2/3.jpeg, not avatars)
  const featured = [
    { img: `${L}/creator1.jpeg`, name: "Aarav Creates", tag: "Design", bio: "Practical tutorials and creative experiments." },
    { img: `${L}/creator2.jpeg`, name: "Maya Music", tag: "Music", bio: "Original songs, stems and production notes." },
    { img: `${L}/creator3.jpeg`, name: "Rohan Tech", tag: "Tech", bio: "Architecture notes and coding walkthroughs." },
  ];

  const testimonials = [
    { img: `${L}/Gemini_Generated_Image_585212cddf46fdb9.jpeg`, name: "Aarav Creates", role: "Design Creator", quote: "CraftFund let me turn my tutorials into a sustainable income. The tier system is intuitive and my supporters love the exclusive content." },
    { img: `${L}/Gemini_Generated_Image_b8ff86719df7959a.jpeg`, name: "Maya Music", role: "Music Creator", quote: "I was skeptical about membership platforms, but CraftFund's checkout flow is seamless. My fans can support me in seconds." },
    { img: `${L}/Gemini_Generated_Image_e187fc5e90afdd0c.jpeg`, name: "Rohan Tech", role: "Tech Creator", quote: "The analytics dashboard helps me understand what my audience wants. I've doubled my subscriber base in 3 months." },
  ];

  const faqs = [
    { q: "How does CraftFund work?", a: "Creators set up membership tiers with different benefits. Supporters subscribe to access exclusive content. Payments are processed securely via Khalti." },
    { q: "What fees does CraftFund charge?", a: "We take a flat 5% platform fee on each transaction. Creators keep 95% of their earnings. No hidden fees, no monthly charges." },
    { q: "Can I cancel my membership anytime?", a: "Yes. Memberships last one month and do not auto-renew. You can cancel anytime and keep access until the end of your billing period." },
    { q: "How do I become a creator?", a: "Sign up, choose 'Creator' as your role, set up your profile and membership tiers, and start publishing. Verification takes 24-48 hours." },
    { q: "Is my payment information secure?", a: "All payments are processed through Khalti, Nepal's leading payment gateway. We never store your card details on our servers." },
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
          <nav className="hidden items-center gap-5 text-sm font-medium text-white/90 md:flex">
            <Link to="/explore" className="hover:text-white">Explore</Link>
            <Link to="/login" className="hover:text-white">Log in</Link>
            <Link to="/signup" className="rounded-xl bg-white px-4 py-2 font-semibold text-purple-700 hover:bg-purple-50">Get Started</Link>
          </nav>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white md:hidden" aria-label="Menu">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-white/20 bg-white/95 px-4 py-4 backdrop-blur md:hidden">
            <Link to="/explore" className="block font-medium text-slate-900" onClick={() => setMobileMenuOpen(false)}>Explore</Link>
            <Link to="/login" className="block font-medium text-slate-900" onClick={() => setMobileMenuOpen(false)}>Log in</Link>
            <Link to="/signup" className="block rounded-xl bg-purple-700 px-4 py-2 text-center font-semibold text-white" onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden">
        <img src={`${L}/hero.jpeg`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-purple-800/85 via-purple-900/80 to-slate-950/85" />
        <div className="mx-auto max-w-7xl px-4 py-32 text-center sm:py-40">
          <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur">Where creator communities thrive</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-tight text-white sm:text-6xl">Support the creators you love. Get the content you can't find anywhere else.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-purple-100">Join memberships, unlock exclusive posts and behind-the-scenes drops, and power the people making the things you care about.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link to="/signup" className="rounded-xl bg-white px-8 py-4 font-semibold text-purple-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-purple-50">Start supporting</Link>
            <Link to="/explore" className="rounded-xl border-2 border-white/70 px-8 py-4 font-semibold text-white transition hover:bg-white/10">Become a creator</Link>
          </div>
          <p className="mt-6 text-sm text-purple-200">{creatorCount !== null ? `${creatorCount}+ creators` : "Hundreds of creators"} · one flat 5% platform fee · cancel anytime</p>
        </div>
      </section>

  

      {/* ── Featured creators (static images) ── */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-20">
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
      </FadeInSection>

      {/* ── How it works (slideshow) ── */}
      {/* ── How it works (full-bleed slideshow) ── */}
<FadeInSection className="bg-slate-50 py-20">
  <h2 className="mb-10 px-4 text-center text-3xl font-bold sm:text-4xl">How CraftFund works</h2>
  <Slideshow />
</FadeInSection>

      {/* ── For creators / supporters ── */}
      <FadeInSection className="mx-auto max-w-7xl px-4 py-20">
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
      </FadeInSection>

      {/* ── Testimonials ── */}
      <FadeInSection className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold sm:text-4xl">What creators say</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="rounded-2xl bg-white p-8 shadow-sm">
                <img src={t.img} alt={t.name} className="mb-4 h-16 w-16 rounded-full object-cover" />
                <p className="mb-4 italic text-slate-600">"{t.quote}"</p>
                <div>
                  <p className="font-bold text-slate-900">{t.name}</p>
                  <p className="text-sm text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </FadeInSection>

      {/* ── FAQ ── */}
      <FadeInSection className="mx-auto max-w-3xl px-4 py-20">
        <h2 className="mb-10 text-center text-3xl font-bold sm:text-4xl">Frequently asked questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <button onClick={() => setFaqOpen(faqOpen === idx ? null : idx)} className="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-slate-900 hover:bg-slate-50">
                {faq.q}
                <span className="text-2xl text-purple-700">{faqOpen === idx ? "−" : "+"}</span>
              </button>
              {faqOpen === idx && <div className="px-6 pb-4 text-slate-600">{faq.a}</div>}
            </div>
          ))}
        </div>
      </FadeInSection>

      {/* ── CTA band ── */}
      <FadeInSection className="relative isolate overflow-hidden">
        <img src={`${L}/hero3.png`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0")} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-purple-900/85" />
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Ready to build your community?</h2>
          <p className="mx-auto mt-4 max-w-xl text-purple-100">Join CraftFund today and turn your passion into a membership.</p>
          <Link to="/signup" className="mt-8 inline-block rounded-xl bg-white px-8 py-4 font-semibold text-purple-700 hover:bg-purple-50">Get started free</Link>
        </div>
      </FadeInSection>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 py-10 text-sm text-slate-400">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <img src={`${L}/logo-white.svg`} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} className="h-6 w-6" />
                <span className="text-lg font-bold text-white">CraftFund</span>
              </div>
              <p>A creator membership platform built in Nepal.</p>
            </div>
            <div>
              <h4 className="mb-3 font-bold text-white">Platform</h4>
              <ul className="space-y-2">
                <li><Link to="/explore" className="hover:text-white">Explore</Link></li>
                <li><Link to="/signup" className="hover:text-white">Become a creator</Link></li>
                <li><Link to="/login" className="hover:text-white">Log in</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-bold text-white">Company</h4>
              <ul className="space-y-2">
                <li><a href="#" className="hover:text-white">About</a></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-bold text-white">Legal</h4>
              <ul className="space-y-2">
                <li><a href="#" className="hover:text-white">Terms</a></li>
                <li><a href="#" className="hover:text-white">Privacy</a></li>
                <li><a href="#" className="hover:text-white">Cookies</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-slate-800 pt-8 text-center">
            <p>© {new Date().getFullYear()} CraftFund. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}