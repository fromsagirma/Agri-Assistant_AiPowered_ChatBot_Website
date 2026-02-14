import React, { useEffect, useState } from "react";
import API from "../utils/api";

export default function AdminUpload() {
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);

  const fetchFiles = async () => {
    const res = await API.get("/admin/files");
    setFiles(res.data);
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const upload = async () => {
    const form = new FormData();
    form.append("file", file);
    await API.post("/admin/upload", form);
    fetchFiles();
  };

  return (
    <div className="fade-in">
      <h2>Admin PDF Upload</h2>
      <input type="file" onChange={e=>setFile(e.target.files[0])} />
      <button onClick={upload}>Upload</button>

      <ul>
        {files.map(f => <li key={f._id}>{f.title}</li>)}
      </ul>
    </div>
  );
}
