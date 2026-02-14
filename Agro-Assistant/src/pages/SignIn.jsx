import React, { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import API, { getAuthErrorMessage } from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import "./Auth.css";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  // ✅ Reset fields every time page loads
  useEffect(() => {
    setEmail("");
    setPassword("");
    setError("");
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

  // Google login (redirect to backend)
  const handleGoogleLogin = () => {
    window.location.href = `${
      import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
    }/api/auth/google`;
  };

  // Facebook login
  const handleFacebookLogin = () => {
    if (!window.FB) {
      alert("Facebook SDK not loaded");
      return;
    }

    window.FB.login(
      async (response) => {
        if (response.authResponse) {
          try {
            const accessToken = response.authResponse.accessToken;
            const { data } = await API.post("/auth/facebook", { accessToken });
            localStorage.setItem("token", data.token);
            setUser(data.user);
            navigate("/");
          } catch (err) {
            setError("Facebook login failed");
          }
        } else {
          setError("Facebook login was cancelled");
        }
      },
      { scope: "public_profile,email" }
    );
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

      <button onClick={handleGoogleLogin} className="google-btn">
        Sign in with Google
      </button>

      <button onClick={handleFacebookLogin} className="facebook-btn">
        Sign in with Facebook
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
