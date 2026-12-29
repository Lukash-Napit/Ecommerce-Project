import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(user.role === "CREATOR" ? "/creator/dashboard" : "/feed");
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-white">
      <div className="relative overflow-hidden bg-gradient-to-br from-purple-700 to-purple-900 py-24">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h1 className="mb-6 text-6xl font-bold text-white">
            Support creators you love
          </h1>
          <p className="mb-8 text-xl text-purple-100">
            Get exclusive content, behind-the-scenes access, and direct connection with your favorite creators.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/signup" className="rounded-xl bg-white px-8 py-4 font-semibold text-purple-700 hover:bg-purple-50">
              Get Started
            </Link>
            <Link to="/explore" className="rounded-xl border-2 border-white px-8 py-4 font-semibold text-white hover:bg-white/10">
              Explore Creators
            </Link>
          </div>
        </div>
      </div>

      <div className="py-20">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-12 text-center text-4xl font-bold text-slate-900">Why CraftFund?</h2>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-8">
              <div className="mb-4 text-4xl">🎨</div>
              <h3 className="mb-2 text-xl font-bold">Exclusive Content</h3>
              <p className="text-slate-600">Access tutorials, behind-the-scenes, and premium posts from creators.</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-8">
              <div className="mb-4 text-4xl">💬</div>
              <h3 className="mb-2 text-xl font-bold">Direct Connection</h3>
              <p className="text-slate-600">Chat with creators, join communities, and get personalized content.</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-8">
              <div className="mb-4 text-4xl">🚀</div>
              <h3 className="mb-2 text-xl font-bold">Support Growth</h3>
              <p className="text-slate-600">Help creators do what they love and grow their craft.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}