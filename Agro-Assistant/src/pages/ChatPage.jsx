import React, { useState, useEffect } from "react";
import ChatWidget from "../Components/ChatWidget";
import AppHeader from "../Components/AppHeader";
import API from "../utils/api";
import "./ChatPage.css";

export default function ChatPage() {
  const [history, setHistory] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);

  // Fetch chat history on mount (API adds Bearer token from localStorage)
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await API.get("/chat/history");
        const chats = res.data?.history ?? res.data ?? [];
        setHistory(Array.isArray(chats) ? chats : []);

        if (chats.length) setSelectedChat(chats[chats.length - 1]);
      } catch (err) {
        console.error("Failed to load chat history:", err);
      }
    };

    fetchHistory();
  }, []);

  // Handler to update chat after sending a new message
  const handleUpdateChat = (newMessage, botReply) => {
  const updatedChat = selectedChat
    ? {
        ...selectedChat,
        history: [...(selectedChat.history || []), { user: newMessage, bot: botReply }],
      }
    : { _id: Date.now(), history: [{ user: newMessage, bot: botReply }] };

  setHistory((prev) =>
    selectedChat
      ? prev.map((chat) => (chat._id === selectedChat._id ? updatedChat : chat))
      : [...prev, updatedChat]
  );

  setSelectedChat(updatedChat);
};


  return (
    <div className="chat-page-wrap">
      <AppHeader />
    <div className="chat-layout">
      {/* Sidebar with chat history */}
      <div className="chat-sidebar">
        <h3>Chat History</h3>
        {history.map((chat, i) => (
          <div
            key={i}
            className={`chat-item ${selectedChat?._id === chat._id ? "active" : ""}`}
            onClick={() => setSelectedChat(chat)}
          >
            {chat.question}
          </div>
        ))}
      </div>

      {/* Main chat widget */}
      <div className="chat-main">
        <ChatWidget
          selectedChat={selectedChat}
          onSendMessage={handleUpdateChat} // pass handler to update history
        />
      </div>
    </div>
    </div>
  );
}
