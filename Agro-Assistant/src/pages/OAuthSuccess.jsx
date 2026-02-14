import React, { useEffect, useContext } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import API from "../utils/api";
import { AuthContext } from "../context/AuthContext";

export default function OAuthSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      navigate("/signin");
      return;
    }

    const finishLogin = async () => {
      try {
        localStorage.setItem("token", token);

        // Fetch user profile
        const { data } = await API.get("/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUser(data.user);
        navigate("/");
      } catch (err) {
        console.error("OAuth success error:", err);
        navigate("/signin");
      }
    };

    finishLogin();
  }, [searchParams, navigate, setUser]);

  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      <h2>Signing you in...</h2>
      <p>Please wait.</p>
    </div>
  );
}
