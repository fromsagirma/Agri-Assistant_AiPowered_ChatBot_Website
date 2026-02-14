import React, { useEffect, useState } from "react";
import API from "../utils/api";
import ChatWidget from "./ChatWidget";
import "./ChatLayout.css";

export default function ChatLayout() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await API.get("/chat/history");
        setHistory(res.data || []);
      } catch (e) {
        console.error("Failed to load history");
      }
    };
    loadHistory();
  }, []);

  return (
    <div className="chat-layout">
      <div className="chat-sidebar">
        <h3>Chat History</h3>
        {history.map((h) => (
          <div key={h._id} className="chat-history-item">
            {h.question.slice(0, 30)}...
          </div>
        ))}
      </div>

      <div className="chat-main">
        <ChatWidget />
      </div>
    </div>
  );
}
