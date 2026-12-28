import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function SignUp() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"SUPPORTER" | "CREATOR">("SUPPORTER");
  const [category, setCategory] = useState("Design");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        role,
        category: role === "CREATOR" ? category : undefined,
      });
      navigate("/explore", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/explore" className="text-sm font-semibold text-purple-700">
          ← Back to CraftFund
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-slate-950">Sign up</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create your CraftFund account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Account type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("SUPPORTER")}
                className={`rounded-xl border py-2 text-sm font-semibold ${
                  role === "SUPPORTER"
                    ? "border-purple-600 bg-purple-50 text-purple-700"
                    : "border-slate-300 text-slate-600"
                }`}
              >
                Supporter
              </button>
              <button
                type="button"
                onClick={() => setRole("CREATOR")}
                className={`rounded-xl border py-2 text-sm font-semibold ${
                  role === "CREATOR"
                    ? "border-purple-600 bg-purple-50 text-purple-700"
                    : "border-slate-300 text-slate-600"
                }`}
              >
                Creator
              </button>
            </div>
          </div>

          {role === "CREATOR" ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-500"
              >
                <option value="Design">Design</option>
                <option value="Music">Music</option>
                <option value="Tech">Tech</option>
                <option value="Writing">Writing</option>
                <option value="Fitness">Fitness</option>
                <option value="Education">Education</option>
              </select>
            </div>
          ) : null}

          {error ? (
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-purple-700">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}