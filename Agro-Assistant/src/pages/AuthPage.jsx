import React, { useState } from "react";
import API from "../utils/api";

export default function AuthPage() {
  const [mode, setMode] = useState("signin"); // "signin" or "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const resetErrors = () => setError("");

  const handleSignup = async () => {
    resetErrors();

    if (!name || !email || !password) {
      setError("Please fill in name, email, and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/signup", {
        name,
        email,
        password,
      });

      // Save token
      localStorage.setItem("token", res.data.token);

      alert("✅ Signup successful! You are now logged in.");
      // You can redirect to chat page here if you want
      // navigate("/chat");
    } catch (err) {
      console.error("Signup error:", err);
      setError(
        err.response?.data?.error || "Signup failed. Check server logs."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignin = async () => {
    resetErrors();

    if (!email || !password) {
      setError("Please fill in email and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/signin", {
        email,
        password,
      });

      // Save token
      localStorage.setItem("token", res.data.token);

      alert("✅ Signin successful!");
      // You can redirect to chat page here if you want
      // navigate("/chat");
    } catch (err) {
      console.error("Signin error:", err);
      setError(
        err.response?.data?.error || "Signin failed. Check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "40px auto", padding: 20 }}>
      <h2>{mode === "signup" ? "Create Account" : "Sign In"}</h2>

      {error && (
        <div style={{ color: "red", marginBottom: 10 }}>
          {error}
        </div>
      )}

      {mode === "signup" && (
        <div style={{ marginBottom: 10 }}>
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: "100%", padding: 8 }}
          />
        </div>
      )}

      <div style={{ marginBottom: 10 }}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 8 }}
        />
      </div>

      <div style={{ marginBottom: 10 }}>
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 8 }}
        />
      </div>

      {mode === "signup" ? (
        <button
          onClick={handleSignup}
          disabled={loading}
          style={{ width: "100%", padding: 10 }}
        >
          {loading ? "Signing up..." : "Signup"}
        </button>
      ) : (
        <button
          onClick={handleSignin}
          disabled={loading}
          style={{ width: "100%", padding: 10 }}
        >
          {loading ? "Signing in..." : "Signin"}
        </button>
      )}

      <div style={{ marginTop: 15, textAlign: "center" }}>
        {mode === "signup" ? (
          <span>
            Already have an account?{" "}
            <button onClick={() => setMode("signin")}>Sign in</button>
          </span>
        ) : (
          <span>
            Don’t have an account?{" "}
            <button onClick={() => setMode("signup")}>Create one</button>
          </span>
        )}
      </div>
    </div>
  );
}
