import AppHeader from "../Components/AppHeader";
import Hero from "../Components/Hero";
import Features from "../Components/Features";
import PoweredBy from "../Components/PoweredBy";
import ChatWidget from "../Components/ChatWidget";
import "./Home.css";

export default function Home() {
  return (
    <div className="home">
      <AppHeader />
      <Hero />
      <Features />
      <PoweredBy />
      <ChatWidget />
    </div>
  );
}
