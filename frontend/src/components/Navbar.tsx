import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-purple-700">
          CraftFund
        </Link>

        {/* Desktop Nav */}
        <div className="flex items-center gap-6">
          {user ? (
            <>
              {/* Feed — only for supporters */}
              {user.role === "SUPPORTER" && (
                <Link to="/feed" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                  Feed
                </Link>
              )}

              <Link to="/explore" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                Explore
              </Link>

              {/* Cart Icon */}
              {user.role === "SUPPORTER" && (
                <Link to="/cart" className="relative text-slate-700 hover:text-purple-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {items.length > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                      {items.length}
                    </span>
                  )}
                </Link>
              )}

              {/* Role-based Dashboard Links */}
              {user.role === "CREATOR" && (
                <Link to="/creator/dashboard" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                  Studio
                </Link>
              )}
              {user.role === "SUPPORTER" && (
                <Link to="/supporter/dashboard" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                  Dashboard
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link to="/admin/overview" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                  Admin
                </Link>
              )}

              {/* User Profile & Logout */}
              <div className="flex items-center gap-3 border-l border-slate-200 pl-6">
                <span className="text-sm font-medium text-slate-700">
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/explore" className="text-sm font-medium text-slate-700 hover:text-purple-700">
                Explore
              </Link>
              <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Log in
              </Link>
              <Link to="/signup" className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-medium text-white hover:bg-purple-800">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}