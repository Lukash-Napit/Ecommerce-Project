import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/creator/dashboard", label: "Overview" },
  { to: "/creator/posts", label: "Posts" },
  { to: "/creator/memberships", label: "Memberships" },
  { to: "/creator/subscribers", label: "Subscribers" },
  { to: "/creator/earnings", label: "Earnings" },
  { to: "/creator/analytics", label: "Analytics" },
  { to: "/creator/settings", label: "Settings" },
];

export default function CreatorLayout() {
  const { user } = useAuth();

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4">
        <p className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Creator Studio
        </p>
        <p className="mt-1 px-2 text-sm font-bold text-slate-900">
          {user?.name}
        </p>

        <nav className="mt-4 space-y-1">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded-xl px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-purple-600 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <Link
            to={`/creator/${user?.username}`}
            className="block rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Public Profile
          </Link>
        </div>
      </aside>

      <main className="min-w-0">
        <Outlet />
      </main>
    </div>
  );
}