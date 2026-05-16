import React, { useState, useContext, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import API, { getAuthErrorMessage } from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import "./Auth.css";

const ERROR_MESSAGES = {
  "signin-failed": "Sign-in didn't complete. Please try again.",
  "google-not-configured": "Google sign-in is not set up. Use email and password.",
};

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    setEmail("");
    setPassword("");
    const urlError = searchParams.get("error");
    setError(urlError ? (ERROR_MESSAGES[urlError] || "Something went wrong. Please try again.") : "");
    if (urlError) {
      setSearchParams({}, { replace: true });
    }
  }, []);

  // Email/password login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await API.post("/auth/signin", { email, password });
      localStorage.setItem("token", data.token);
      setUser(data.user);
      navigate("/");
    } catch (err) {
      setError(getAuthErrorMessage(err) || "Login failed");
    }
  };

  const handleGoogleLogin = () => {
    setError("");
    // Use relative path so Vite proxy handles the connection to backend
    window.location.href = "/api/auth/google";
  };

  return (
    <div className="auth-page">
      <div className="auth-container fade-in">
        <img src="/logo.png" alt="Agro AI" className="auth-logo" />
        <h2>Sign In</h2>

      {error && <p className="error-text">{error}</p>}

      <form onSubmit={handleSubmit} autoComplete="off">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="off"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="new-password"
          required
        />
        <button type="submit">Sign In</button>
      </form>

      <div style={{ margin: "16px 0", textAlign: "center" }}>or</div>

      <button type="button" onClick={handleGoogleLogin} className="google-btn">
        <svg className="auth-google-icon" viewBox="0 0 24 24" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Sign in with Google
      </button>

      <p style={{ marginTop: "12px" }}>
        Don’t have an account? <Link to="/signup">
          Sign Up
          <svg className="auth-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </Link>
      </p>
      </div>
    </div>
  );
}
