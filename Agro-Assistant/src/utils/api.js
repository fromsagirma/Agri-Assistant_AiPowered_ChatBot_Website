import axios from "axios";

// In dev, use relative /api so Vite proxy forwards to backend (no CORS, same origin)
const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "/api" : "http://localhost:5000/api");

const API = axios.create({
  baseURL,
  timeout: 120000, // 2 min default; chat uses 3 min override
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Let axios set multipart/form-data for FormData; use JSON for other bodies
  if (!config.headers["Content-Type"]) {
    config.headers["Content-Type"] =
      config.data instanceof FormData ? undefined : "application/json";
  }
  return config;
});

/** Returns a user-friendly message for auth/API errors. */
export function getAuthErrorMessage(err) {
  if (!err.response) {
    const msg = (err.message || "").toLowerCase();
    if (msg.includes("network") || err.code === "ERR_NETWORK" || err.code === "ERR_CONNECTION_REFUSED") {
      return "We can't reach the server. Please check that the app is running and try again.";
    }
    if (msg.includes("timeout") || err.code === "ECONNABORTED") {
      return "The request took too long. Please try again.";
    }
    return "Something went wrong. Please try again.";
  }
  return err.response?.data?.error || "Something went wrong. Please try again.";
}

export default API;
