import React, { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthContext } from "./context/AuthContext";

import Home       from "./pages/Home";
import SignIn     from "./pages/SignIn";
// FIX: Import casing corrected. File is "Signup.jsx" (lowercase u), not "SignUp.jsx".
// On case-sensitive file systems (Linux/Mac in CI/Docker) the old import would crash.
import SignUp     from "./pages/Signup";
import ChatPage   from "./pages/ChatPage";
import AdminUpload from "./pages/AdminUpload";
import OAuthSuccess from "./pages/OAuthSuccess";

// ─── Route guards ─────────────────────────────────────────────────────────────

/** Redirects to /signin if user is not authenticated. */
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user)   return <Navigate to="/signin" replace />;
  return children;
};

// FIX: AdminRoute is now actually used for the /admin path (was ProtectedRoute before,
// meaning any logged-in user could access the admin knowledge-base UI).
/** Redirects to / if user is not authenticated OR is not an admin. */
const AdminRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user)               return <Navigate to="/signin" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return children;
};

// ─── App routes ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/signin"        element={<SignIn />} />
      <Route path="/signup"        element={<SignUp />} />
      <Route path="/oauth-success" element={<OAuthSuccess />} />

      {/* Protected — any authenticated user */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chat"
        element={
          <ProtectedRoute>
            <ChatPage />
          </ProtectedRoute>
        }
      />

      {/* FIX: Admin route now uses AdminRoute guard (role === "admin" required). */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminUpload />
          </AdminRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
