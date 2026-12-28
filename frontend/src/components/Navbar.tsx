import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link
          to={
            user?.role === "CREATOR"
              ? "/creator/dashboard"
              : user?.role === "ADMIN"
                ? "/admin/overview"
                : "/explore"
          }
          className="text-xl font-bold text-purple-700"
        >
          CraftFund
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
          {user?.role === "CREATOR" ? (
            <>
              <NavLink to="/creator/dashboard">Dashboard</NavLink>
              <NavLink to="/creator/posts">Posts</NavLink>
              <NavLink to="/creator/memberships">Memberships</NavLink>
              <NavLink to="/creator/subscribers">Subscribers</NavLink>
              <NavLink to="/creator/earnings">Earnings</NavLink>
              <NavLink to="/creator/analytics">Analytics</NavLink>
              <NavLink to="/explore">Explore</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/explore">Explore Creators</NavLink>
              {user ? (
                <>
                  <NavLink to="/supporter/dashboard">Dashboard</NavLink>
                  <NavLink to="/supporter/memberships">My Memberships</NavLink>
                  <NavLink to="/supporter/payment-history">
                    Payment History
                  </NavLink>
                </>
              ) : null}
            </>
          )}

          {user?.role === "ADMIN" ? (
            <Link to="/admin/overview" className="font-semibold text-purple-700">
              Admin
            </Link>
          ) : null}

          {user ? (
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Log out ({user.name})
            </button>
          ) : (
            <>
              <Link to="/login" className="text-slate-600 hover:text-purple-600">
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-purple-600 px-3.5 py-1.5 text-white hover:bg-purple-700"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}