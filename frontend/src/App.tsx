
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import { Navigate } from "react-router-dom";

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

import Login from "./components/Login";
import SignUp from "./components/SignUp";
import Navbar from "./components/Navbar";

import CreatorProfilePage from "./pages/CreatorProfilePage";
import ExplorePage from "./pages/ExplorePage";
import MembershipPage from "./pages/MembershipPage";
import MyMembershipsPage from "./pages/MyMembershipsPage";
import PaymentHistoryPage from "./pages/PaymentHistoryPage";
import SupporterDashboard from "./pages/SupporterDashboard";

function AppContent() {
  const location = useLocation();

  const hideNavbar =
  location.pathname === "/" ||
  location.pathname === "/login" ||
  location.pathname === "/register";

  return (
    <>
      {!hideNavbar && <Navbar />}

      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<SignUp />} />

        <Route path="/creator/:username" element={<CreatorProfilePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/membership/:username" element={<MembershipPage />} />

        <Route path="/my-memberships" element={<MyMembershipsPage />} />
        <Route path="/payment-history" element={<PaymentHistoryPage />} />
        <Route path="/dashboard" element={<SupporterDashboard />} />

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
      </Routes>
    </>
  );

  
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;