import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearAdminSession, getAdminEmail } from "./api";

const navigation = [
  { to: "/admin/overview", label: "Overview" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/creators", label: "Creators" },
  { to: "/admin/posts", label: "Posts" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/transactions", label: "Transactions" },
  { to: "/admin/reports", label: "Reports" },
  { to: "/admin/notifications", label: "Notifications" },
  { to: "/admin/settings", label: "Settings" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const email = getAdminEmail();

  const handleLogout = () => {
    clearAdminSession();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 px-4 py-6 text-white md:sticky md:top-0 md:flex md:h-screen">
        <Link to="/admin/overview" className="px-3">
          <span className="block text-2xl font-bold tracking-tight">
            CraftFund
          </span>
          <span className="mt-1 block text-xs font-medium uppercase tracking-[0.2em] text-purple-300">
            Admin console
          </span>
        </Link>

        <nav className="mt-8 flex-1 space-y-1">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-purple-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <Link
          to="/explore"
          className="mt-6 rounded-xl border border-slate-700 px-3 py-2.5 text-center text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          ← Back to CraftFund
        </Link>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-4 md:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-600">
              Platform administration
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">
              CraftFund Admin
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">
              {email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </header>

        <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                  isActive
                    ? "bg-purple-700 text-white"
                    : "bg-slate-100 text-slate-600"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}