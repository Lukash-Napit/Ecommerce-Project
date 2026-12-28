
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import Login from "./components/Login";
import SignUp from "./components/SignUp";
import Navbar from "./components/Navbar";

import CreatorProfilePage from "./pages/CreatorProfilePage";
import ExplorePage from "./pages/ExplorePage";
import MembershipPage from "./pages/MembershipPage";
import MyMembershipsPage from "./pages/MyMembershipsPage";
import PaymentHistoryPage from "./pages/PaymentHistoryPage";
import SupporterDashboard from "./pages/SupporterDashboard";
import CreatorDashboard from "./pages/CreatorDashboard";
import CreatePostPage from "./pages/CreatePostPage";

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
        <Route path="/creator-dashboard" element={<CreatorDashboard />} />
        <Route path="/creator-post/new" element={<CreatePostPage />} />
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
