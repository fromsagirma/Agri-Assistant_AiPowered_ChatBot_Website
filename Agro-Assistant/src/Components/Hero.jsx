import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import "./Hero.css";

const Hero = () => {
  const { user } = useContext(AuthContext);

  return (
    <section className="hero">
      <div className="hero-inner fade-in">
        <div className="hero-logo">
          <img src="/logo.png" alt="Agro Assistant" />
        </div>

        <h1 className="hero-title">Agro Assistant</h1>

        <p className="hero-text">
          RAG-powered agricultural intelligence. Query your knowledge base, get
          grounded answers from your documents, and leverage Gemini AI for crops,
          best practices, and scalable insights—all in one assistant.
        </p>
        <div className="hero-buttons">
          {!user && (
            <>
              <Link to="/signin" className="btn primary">Sign In</Link>
              <Link to="/signup" className="btn secondary">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Hero;
