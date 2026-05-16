import React, { useState, useRef, useEffect, useContext } from "react";
import API from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import "./ChatWidget.css";

// Base URL for SSE streaming (uses Vite proxy in dev, direct in prod)
const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "" : "http://localhost:5000");

export default function ChatWidget() {
  const [message,     setMessage]     = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [isOpen,      setIsOpen]      = useState(false);
  const [isTyping,    setIsTyping]    = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [pastChats,   setPastChats]   = useState([]);
  const messagesEndRef = useRef(null);
  const abortRef       = useRef(null); // FIX: track active fetch so we can abort on unmount

  const { user } = useContext(AuthContext);

  // Auto-scroll to the bottom whenever chat changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isTyping]);

  // Abort any in-flight SSE request when widget closes / component unmounts
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // ─── Load chat history from the API ────────────────────────────────────────
  const loadHistory = async () => {
    try {
      const res = await API.get("/chat/history");
      setPastChats(res.data || []);
      setShowHistory(true);
    } catch {
      setPastChats([]);
      setShowHistory(true); // still show panel (empty state)
    }
  };

  // ─── Resume a past conversation ─────────────────────────────────────────────
  const resumeConversation = (item) => {
    setChatHistory([
      { role: "user", content: item.question },
      { role: "ai",   content: item.answer   },
    ]);
    setShowHistory(false);
  };

  // ─── FIX: SSE streaming send ────────────────────────────────────────────────
  // Uses fetch + ReadableStream to consume the SSE endpoint /api/chat/stream.
  // Falls back to the non-streaming /api/chat if streaming fails.
  const handleSend = async () => {
    if (!message.trim() || isTyping) return;

    const userMessage = message.trim();
    setMessage("");
    setChatHistory((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsTyping(true);

    // Placeholder bot bubble that we stream text into
    setChatHistory((prev) => [...prev, { role: "ai", content: "" }]);

    // Abort any previous request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let usedStreaming = false;

    try {
      const token   = localStorage.getItem("token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const response = await fetch(`${API_BASE}/api/chat/stream`, {
        method:  "POST",
        headers,
        body:    JSON.stringify({ message: userMessage }),
        signal:  controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      usedStreaming = true;
      const reader  = response.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = "";

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE lines end with \n\n — parse each complete event
        const lines = buffer.split("\n\n");
        buffer = lines.pop(); // keep incomplete trailing chunk

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(line.slice(6));

            if (payload.error) {
              // Stream signalled an error — update last bubble with error text
              setChatHistory((prev) => {
                const next = [...prev];
                next[next.length - 1] = { role: "ai", content: `⚠️ ${payload.error}` };
                return next;
              });
              break;
            }

            if (payload.delta) {
              // Append streamed token to the last bubble
              setChatHistory((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                next[next.length - 1] = {
                  ...last,
                  content: last.content + payload.delta,
                };
                return next;
              });
            }
          } catch {
            // Malformed SSE chunk — ignore
          }
        }
      }
    } catch (err) {
      if (err.name === "AbortError") {
        // User closed widget — silently stop
        setIsTyping(false);
        return;
      }

      // ── Fallback: non-streaming endpoint ──────────────────────────────────
      if (!usedStreaming) {
        try {
          const res    = await API.post("/chat", { message: userMessage }, { timeout: 180000 });
          const answer = res.data?.answer || "No response.";
          setChatHistory((prev) => {
            const next = [...prev];
            next[next.length - 1] = { role: "ai", content: answer };
            return next;
          });
        } catch (fallbackErr) {
          const msg =
            fallbackErr.response?.data?.error ||
            fallbackErr.message ||
            "Sorry, I couldn't get a response. Please try again.";
          setChatHistory((prev) => {
            const next = [...prev];
            next[next.length - 1] = { role: "ai", content: msg };
            return next;
          });
        }
      } else {
        // Streaming started but failed mid-way — show an in-bubble error note
        setChatHistory((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (!last.content) {
            next[next.length - 1] = {
              role:    "ai",
              content: "⚠️ Connection dropped. Please try again.",
            };
          }
          return next;
        });
      }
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

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month:  "short",
        day:    "numeric",
        hour:   "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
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
          {/* Header */}
          <div className="chat-widget-header">
            <span>Agro Assistant</span>
            <div className="chat-widget-header-actions">
              {/* Only show history button when user is logged in */}
              {user && (
                <button
                  type="button"
                  className="chat-widget-history-btn"
                  onClick={loadHistory}
                  title="Chat history"
                  aria-label="Chat history"
                >
                  🕐
                </button>
              )}
              <button
                type="button"
                className="chat-widget-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {showHistory ? (
            /* ── History panel ─────────────────────────────────────────────── */
            <div className="chat-history-panel">
              <button
                type="button"
                className="chat-history-back"
                onClick={() => setShowHistory(false)}
              >
                ← Back to chat
              </button>
              <div className="chat-history-list">
                {pastChats.length === 0 && (
                  <p className="chat-history-empty">No past conversations yet.</p>
                )}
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
            /* ── Chat panel ────────────────────────────────────────────────── */
            <>
              <div className="chat-messages">
                {chatHistory.length === 0 && !isTyping && (
                  <div className="chat-widget-placeholder">
                    Ask me anything about agriculture or our services.
                  </div>
                )}

                {chatHistory.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`message ${msg.role === "user" ? "user" : "bot"}`}
                  >
                    <strong>{msg.role === "user" ? "You" : "AgroBot"}</strong>
                    {/* FIX: Render streamed content with whitespace preserved */}
                    <div className="message-content" style={{ whiteSpace: "pre-wrap" }}>
                      {msg.content}
                      {/* Blinking cursor while THIS bubble is being streamed */}
                      {msg.role === "ai" &&
                        idx === chatHistory.length - 1 &&
                        isTyping &&
                        msg.content !== "" && (
                          <span className="stream-cursor">▍</span>
                        )}
                    </div>
                  </div>
                ))}

                {/* Typing indicator shown only before any text arrives */}
                {isTyping &&
                  chatHistory[chatHistory.length - 1]?.content === "" && (
                    <div className="message bot typing-row">
                      <strong>AgroBot</strong>
                      <div className="typing-indicator">
                        <span /><span /><span />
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
                  placeholder="Ask about agriculture…"
                  disabled={isTyping}
                />
                <button type="button" onClick={handleSend} disabled={isTyping}>
                  {isTyping ? "…" : "Send"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
