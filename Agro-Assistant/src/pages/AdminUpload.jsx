import React, { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import API from "../utils/api";
import AppHeader from "../Components/AppHeader";
import { AuthContext } from "../context/AuthContext";
import "./AdminUpload.css";

export default function AdminUpload() {
  const [file,    setFile]    = useState(null);
  const [files,   setFiles]   = useState([]);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // FIX: Read the logged-in user's role. If not admin, show a friendly 403 screen
  // instead of letting the API calls fail silently (they now return 403 from the backend).
  const { user } = useContext(AuthContext);
  const isAdmin  = user?.role === "admin";

  const fetchFiles = async () => {
    try {
      setError("");
      const res = await API.get("/admin/files");
      setFiles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setFiles([]);
      const status = err.response?.status;
      if (status === 403) {
        setError("Access denied. Admin role required to manage the knowledge base.");
      } else {
        const data = err.response?.data;
        setError(data?.message || data?.error || "Failed to load file list.");
      }
    }
  };

  useEffect(() => {
    if (isAdmin) fetchFiles();
  }, [isAdmin]);

  const upload = async () => {
    if (!file) { setError("Please select a file first."); return; }
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await API.post("/admin/upload", form);
      setFile(null);
      setSuccess(res.data?.message || "Document uploaded successfully.");
      fetchFiles();
    } catch (err) {
      const status = err.response?.status;
      const data   = err.response?.data;
      if (status === 403) {
        setError("Access denied. Admin role required.");
      } else {
        setError(data?.message || data?.error || "Upload failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteFile = async (fileName) => {
    if (!fileName) return;
    if (!window.confirm(`Remove "${fileName}" from the knowledge base?`)) return;
    setError("");
    setSuccess("");
    try {
      await API.delete("/admin/files", { params: { name: fileName } });
      setSuccess(`"${fileName}" removed.`);
      fetchFiles();
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || data?.error || "Failed to delete file.");
    }
  };

  // ─── Non-admin view ────────────────────────────────────────────────────────
  // FIX: Show a clear access-denied screen instead of broken API errors.
  if (!isAdmin) {
    return (
      <div className="admin-page-wrap">
        <AppHeader />
        <div className="admin-container fade-in">
          <div className="admin-header">
            <h2>Knowledge base</h2>
            <p className="admin-subtitle" style={{ color: "#c0392b" }}>
              🔒 Admin access required. Your account does not have permission to manage the knowledge base.
            </p>
            <Link to="/" className="admin-back">← Back to home</Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Admin view ────────────────────────────────────────────────────────────
  return (
    <div className="admin-page-wrap">
      <AppHeader />
      <div className="admin-container fade-in">
        <div className="admin-header">
          <h2>Knowledge base</h2>
          <p className="admin-subtitle">
            Upload PDF or text files. Content is chunked and indexed for the RAG chatbot.
          </p>
          <Link to="/" className="admin-back">← Back to home</Link>
        </div>

        <div className="admin-upload-card">
          <h3>Upload document</h3>
          {error   && <p className="error-text">{error}</p>}
          {success && <p className="success-text">{success}</p>}
          <div className="admin-form">
            <input
              type="file"
              accept=".pdf,.txt"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError("");
                setSuccess("");
              }}
            />
            <button
              onClick={upload}
              disabled={!file || loading}
              className="admin-upload-btn"
            >
              {loading ? "Uploading…" : "Upload"}
            </button>
          </div>
        </div>

        <div className="admin-files-card">
          <h3>Indexed files</h3>
          {files.length === 0 ? (
            <p className="admin-empty">
              No documents yet. Upload a PDF or .txt to get started.
            </p>
          ) : (
            <ul className="file-list">
              {files.map((f, i) => (
                <li key={f.name + i}>
                  <span className="file-name">{f.name}</span>
                  <span className="file-meta">
                    {f.chunks != null && (
                      <span className="file-chunks">{f.chunks} chunks</span>
                    )}
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => deleteFile(f.name)}
                      title="Remove from knowledge base"
                      aria-label={`Delete ${f.name}`}
                    >
                      <svg
                        width="18" height="18" viewBox="0 0 24 24"
                        fill="none" stroke="currentColor"
                        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
