import React, { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import API, { getAuthErrorMessage } from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import "./Auth.css";

export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  // ✅ Reset fields every time page loads
  useEffect(() => {
    setName("");
    setEmail("");
    setPassword("");
    setError("");
  }, []);

  // Email/password signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const { data } = await API.post("/auth/signup", {
        name,
        email,
        password,
      });

      localStorage.setItem("token", data.token);
      setUser(data.user);
      navigate("/");
    } catch (err) {
      setError(getAuthErrorMessage(err) || "Signup failed");
    }
  };

  // Google signup/login (redirect flow)
  const handleGoogleSignup = () => {
    window.location.href = `${
      import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
    }/api/auth/google`;
  };

  // Facebook signup/login
  const handleFacebookSignup = () => {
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
            setError("Facebook signup failed");
          }
        } else {
          setError("Facebook signup was cancelled");
        }
      },
      { scope: "public_profile,email" }
    );
  };

  return (
    <div className="auth-page">
      <div className="auth-container fade-in">
        <img src="/logo.png" alt="Agro AI" className="auth-logo" />
        <h2>Create Account</h2>

      {error && <p className="error-text">{error}</p>}

      <form onSubmit={handleSubmit} autoComplete="off">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          autoComplete="off"
          required
        />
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
        <button type="submit">Sign Up</button>
      </form>

      <div style={{ margin: "16px 0", textAlign: "center" }}>or</div>

      <button onClick={handleGoogleSignup} className="google-btn">
        Sign up with Google
      </button>

      <button onClick={handleFacebookSignup} className="facebook-btn">
        Sign up with Facebook
      </button>

      <p style={{ marginTop: "12px" }}>
        Already have an account?{" "}
        <Link to="/signin">
          Sign In
          <svg className="auth-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </Link>
      </p>
      </div>
    </div>
  );
}
