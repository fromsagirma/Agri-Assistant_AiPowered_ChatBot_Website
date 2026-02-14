import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../utils/api";
import AppHeader from "../Components/AppHeader";
import "./AdminUpload.css";

export default function AdminUpload() {
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchFiles = async () => {
    try {
      setError("");
      const res = await API.get("/admin/files");
      setFiles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setFiles([]);
      const data = err.response?.data;
      setError(data?.message || data?.error || "Failed to load file list.");
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const upload = async () => {
    if (!file) {
      setError("Please select a file first.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await API.post("/admin/upload", form);
      setFile(null);
      fetchFiles();
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || data?.error || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-page-wrap">
      <AppHeader />
      <div className="admin-container fade-in">
        <div className="admin-header">
          <h2>Knowledge base</h2>
          <p className="admin-subtitle">Upload PDF or text files. Content is chunked and indexed for the RAG chatbot.</p>
          <Link to="/" className="admin-back">← Back to home</Link>
        </div>
        <div className="admin-upload-card">
          <h3>Upload document</h3>
          {error && <p className="error-text">{error}</p>}
          <div className="admin-form">
            <input
              type="file"
              accept=".pdf,.txt"
              onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(""); }}
            />
            <button onClick={upload} disabled={!file || loading} className="admin-upload-btn">
              {loading ? "Uploading…" : "Upload"}
            </button>
          </div>
        </div>
        <div className="admin-files-card">
          <h3>Indexed files</h3>
          {files.length === 0 ? (
            <p className="admin-empty">No documents yet. Upload a PDF or .txt to get started.</p>
          ) : (
            <ul className="file-list">
              {files.map((f, i) => (
                <li key={f.name + i}>
                  <span className="file-name">{f.name}</span>
                  {f.chunks != null && <span className="file-chunks">{f.chunks} chunks</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
