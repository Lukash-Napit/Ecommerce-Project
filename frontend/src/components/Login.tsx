import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loadingRole, setLoadingRole] = useState<"SUPPORTER" | "CREATOR" | "">("");

  const handleLogin = async (selectedRole: "SUPPORTER" | "CREATOR") => {
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoadingRole(selectedRole);

    try {
      const user = await login(email.trim(), password);

      if (user.role === "ADMIN") {
        navigate("/admin/overview", { replace: true });
        return;
      }

      if (selectedRole === "CREATOR" && user.role !== "CREATOR") {
        logout();
        setError(
          "This account is registered as a Supporter. Use 'Continue as Supporter' or sign up as a Creator."
        );
        return;
      }

      if (selectedRole === "SUPPORTER" && user.role !== "SUPPORTER") {
        logout();
        setError(
          "This account is registered as a Creator. Use 'Continue as Creator' to open your Creator Studio."
        );
        return;
      }

      if (selectedRole === "CREATOR") {
        navigate("/creator/dashboard", { replace: true });
      } else {
        navigate("/supporter/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoadingRole("");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleLogin("SUPPORTER");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/explore" className="text-sm font-semibold text-purple-700">
          ← Back to CraftFund
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-slate-950">
          Welcome to CraftFund
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Choose how you want to use your account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">
              Choose account type
            </p>
            <div className="grid gap-2">
              <button
                type="button"
                disabled={loadingRole !== ""}
                onClick={() => void handleLogin("SUPPORTER")}
                className="w-full rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
              >
                {loadingRole === "SUPPORTER"
                  ? "Logging in…"
                  : "Continue as Supporter"}
              </button>
              <button
                type="button"
                disabled={loadingRole !== ""}
                onClick={() => void handleLogin("CREATOR")}
                className="w-full rounded-xl border-2 border-purple-600 bg-white py-3 text-sm font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-60"
              >
                {loadingRole === "CREATOR"
                  ? "Logging in…"
                  : "Continue as Creator"}
              </button>
            </div>
          </div>

          {error ? (
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </form>

        <p className="mt-4 text-xs text-slate-500">
          Supporters join memberships and buy creator products. Creators publish
          posts and manage subscribers.
        </p>

        <p className="mt-6 text-center text-xs text-slate-500">
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-purple-700">
            Sign up
          </Link>
        </p>

        <div className="mt-6 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">Seeded test accounts</p>
          <p className="mt-1">
            Supporter: <code>supporter@craftfund.com</code> /{" "}
            <code>supporter123</code>
          </p>
          <p>
            Creator: <code>aarav@craftfund.com</code> / <code>creator123</code>
          </p>
        </div>
      </div>
    </div>
  );
}