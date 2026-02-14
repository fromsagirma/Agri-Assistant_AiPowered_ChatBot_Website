import "./PoweredBY.css";

const PoweredBy = () => {
  return (
    <section className="powered">
      <div className="powered-inner">
        <h2>Powered by</h2>
        <div className="tech-list">
          <span>React</span>
          <span>Vite</span>
          <span>Node.js</span>
          <span>Express</span>
          <span>MongoDB</span>
          <span>Mongoose</span>
          <span>Gemini</span>
        </div>
      </div>
    </section>
  );
};

export default PoweredBy;
