import { useState } from "react";
import api from "../utils/api";
import "./Admin.css";

export default function Admin() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      setStatus("Uploading...");
      const res = await api.post("/admin/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setStatus(res.data.message || "Uploaded!");
    } catch (err) {
      console.error(err);
      setStatus("Upload failed");
    }
  };

  return (
    <div className="admin-page">
      <h2>Admin: Upload Knowledge Base PDF</h2>

      <form onSubmit={handleSubmit} className="admin-form">
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files[0])}
        />
        <button type="submit">Upload PDF</button>
      </form>

      {status && <p className="status">{status}</p>}
    </div>
  );
}
