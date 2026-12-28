
import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
  const location = useLocation();

  const links = [
    { name: "Explore Creators", path: "/explore" },
    { name: "Dashboard", path: "/dashboard" },
    { name: "Creator Studio", path: "/creator-dashboard" },
    { name: "My Memberships", path: "/my-memberships" },
    { name: "Payment History", path: "/payment-history" },
  ];

  return (
    <nav className="bg-white shadow-md px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">

        <Link to="/explore" className="text-2xl font-bold text-purple-700">
          CraftFund
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          {links.filter((link) => !(location.pathname === "/explore" && link.path === "/creator-dashboard")).map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                location.pathname === link.path
                  ? "bg-purple-600 text-white"
                  : "text-gray-700 hover:bg-purple-50 hover:text-purple-700"
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>

      </div>
    </nav>
  );
}
