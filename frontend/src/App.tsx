import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

// Member 1
import ExplorePage from "./pages/ExplorePage";
import CreatorProfilePage from "./pages/CreatorProfilePage";
import MembershipPage from "./pages/MembershipPage";
import MyMembershipsPage from "./pages/MyMembershipsPage";
import PaymentHistoryPage from "./pages/PaymentHistoryPage";
import PaymentResultPage from "./pages/PaymentResultPage";
import SupporterDashboard from "./pages/SupporterDashboard";
import Login from "./components/Login";
import SignUp from "./components/SignUp";

// Member 2 — Creator Studio
import CreatorLayout from "./creator/CreatorLayout";
import CreatorDashboard from "./creator/CreatorDashBoard";
import CreatorPosts from "./creator/CreatorPosts";
import CreatePost from "./creator/CreatePost";
import EditPost from "./creator/EditPost";
import CreatorMemberships from "./creator/CreatorMemberships";
import CreatorSubscribers from "./creator/CreatorSubscribers";
import CreatorEarnings from "./creator/CreatorEarnings";
import CreatorAnalytics from "./creator/CreatorAnalytics";
import CreatorSettings from "./creator/CreatorSettings";

// Member 3 — Admin
import AdminLogin from "./admin/AdminLogin";
import AdminLayout from "./admin/AdminLayout";
import AdminProtectedRoute from "./admin/AdminProtectedRoute";
import AdminOverview from "./admin/pages/AdminOverview";
import AdminUsers from "./admin/pages/AdminUsers";
import AdminCreators from "./admin/pages/AdminCreators";
import AdminPosts from "./admin/pages/AdminPosts";
import AdminCategories from "./admin/pages/AdminCategories";
import AdminTransactions from "./admin/pages/AdminTransactions";
import AdminReports from "./admin/pages/AdminReports";
import AdminNotifications from "./admin/pages/AdminNotifications";
import AdminSettings from "./admin/pages/AdminSettings";

import { CartProvider } from "./context/CartContext";
import FeedPage from "./pages/FeedPage";
import LandingPage from "./pages/LandingPage";
import CartPage from "./pages/CartPage";

const HIDE_NAVBAR_EXACT = ["/login", "/signup", "/admin/login"];

function hideNavbarFor(pathname: string): boolean {
  if (HIDE_NAVBAR_EXACT.includes(pathname)) return true;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  return false;
}

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-purple-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-950">Page not found</h1>
      <a
        href="/explore"
        className="mt-6 rounded-xl bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white"
      >
        Back to CraftFund
      </a>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const showNavbar = !hideNavbarFor(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {showNavbar ? <Navbar /> : null}

      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Supporter protected */}
        <Route
          path="/supporter/dashboard"
          element={
            <ProtectedRoute role="SUPPORTER">
              <SupporterDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/supporter/memberships"
          element={
            <ProtectedRoute role="SUPPORTER">
              <MyMembershipsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/supporter/payment-history"
          element={
            <ProtectedRoute role="SUPPORTER">
              <PaymentHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/result"
          element={
            <ProtectedRoute role="SUPPORTER">
              <PaymentResultPage />
            </ProtectedRoute>
          }
        />

        {/* Creator Studio (Member 2) */}
        <Route
          path="/creator"
          element={
            <ProtectedRoute role="CREATOR">
              <CreatorLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CreatorDashboard />} />
          <Route path="posts" element={<CreatorPosts />} />
          <Route path="posts/new" element={<CreatePost />} />
          <Route path="create-post" element={<CreatePost />} />
          <Route path="posts/edit/:postId" element={<EditPost />} />
          <Route path="edit-post/:postId" element={<EditPost />} />
          <Route path="memberships" element={<CreatorMemberships />} />
          <Route path="subscribers" element={<CreatorSubscribers />} />
          <Route path="earnings" element={<CreatorEarnings />} />
          <Route path="analytics" element={<CreatorAnalytics />} />
          <Route path="settings" element={<CreatorSettings />} />
        </Route>

        {/* Public creator profile + membership checkout */}
        <Route path="/creator/:username" element={<CreatorProfilePage />} />
        <Route path="/creator/:username/membership" element={<MembershipPage />} />

        {/* Admin (Member 3) */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="creators" element={<AdminCreators />} />
          <Route path="posts" element={<AdminPosts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="transactions" element={<AdminTransactions />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotFound />} />

        <Route path="/" element={<LandingPage />} />
<Route
  path="/feed"
  element={
    <ProtectedRoute role="SUPPORTER">
      <FeedPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/cart"
  element={
    <ProtectedRoute role="SUPPORTER">
      <CartPage />
    </ProtectedRoute>
  }
/>
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
