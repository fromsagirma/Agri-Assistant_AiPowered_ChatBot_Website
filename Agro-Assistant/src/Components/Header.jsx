import React from "react";
import "./Hero.css";

const Hero = () => {
  return (
    <section className="hero">
      <div className="hero-content">
        {/* Logo Placeholder */}
        <div className="hero-logo">
          {/* Replace this div with your <img src="..." /> later */}
          <div className="logo-placeholder">LOGO</div>
        </div>

        {/* Auth Buttons */}
        <div className="hero-actions">
          <button className="btn btn-primary">Sign In</button>
          <button className="btn btn-secondary">Sign Up</button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
