import React, { useState, useRef, useEffect } from "react";
import API from "../utils/api";
import "./ChatWidget.css";

export default function ChatWidget() {
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [pastChats, setPastChats] = useState([]);
  const messagesEndRef = useRef(null);

  const loadHistory = async () => {
    try {
      const res = await API.get("/chat/history");
      setPastChats(res.data || []);
      setShowHistory(true);
    } catch {
      setPastChats([]);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, isTyping]);

  const handleSend = async () => {
    if (!message.trim()) return;
    const userMessage = message.trim();
    setMessage("");
    setChatHistory((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsTyping(true);
    try {
      const res = await API.post("/chat", { message: userMessage }, { timeout: 180000 });
      setChatHistory((prev) => [...prev, { role: "ai", content: res.data.answer || "No response." }]);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || "Sorry, I couldn't get a response. Please try again.";
      setChatHistory((prev) => [...prev, { role: "ai", content: msg }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resumeConversation = (item) => {
    setChatHistory([
      { role: "user", content: item.question },
      { role: "ai", content: item.answer },
    ]);
    setShowHistory(false);
  };

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <>
      <button
        type="button"
        className="chat-widget-fab"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? "✕" : "💬"}
      </button>

      {isOpen && (
        <div className="chat-widget-floating">
          <div className="chat-widget-header">
            <span>Agro Assistant</span>
            <div className="chat-widget-header-actions">
              <button
                type="button"
                className="chat-widget-history-btn"
                onClick={loadHistory}
                title="Chat history"
                aria-label="Chat history"
              >
                🕐
              </button>
              <button type="button" className="chat-widget-close" onClick={() => setIsOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
          </div>
          {showHistory ? (
            <div className="chat-history-panel">
              <button type="button" className="chat-history-back" onClick={() => setShowHistory(false)}>
                ← Back to chat
              </button>
              <div className="chat-history-list">
                {pastChats.length === 0 && <p className="chat-history-empty">No past conversations yet.</p>}
                {pastChats.map((item, idx) => (
                  <button
                    type="button"
                    key={item._id || idx}
                    className="chat-history-item"
                    onClick={() => resumeConversation(item)}
                  >
                    <span className="chat-history-q">{item.question}</span>
                    <span className="chat-history-date">{formatDate(item.createdAt)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="chat-messages">
                {chatHistory.length === 0 && !isTyping && (
                  <div className="chat-widget-placeholder">
                    Ask me anything about agriculture or our services.
                  </div>
                )}
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`message ${msg.role === "user" ? "user" : "bot"}`}>
                    <strong>{msg.role === "user" ? "You" : "AgroBot"}</strong>
                    <div className="message-content">{msg.content}</div>
                  </div>
                ))}
                {isTyping && (
                  <div className="message bot typing-row">
                    <strong>AgroBot</strong>
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="chat-input">
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about agriculture..."
                  disabled={isTyping}
                />
                <button type="button" onClick={handleSend} disabled={isTyping}>
                  Send
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
