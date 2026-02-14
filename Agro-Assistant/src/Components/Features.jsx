import "./Features.css";

const Features = () => {
  return (
    <section className="features">
      <div className="features-inner">
        <div className="feature-card">
          <div className="icon-box">📄</div>
          <h3>RAG from PDFs</h3>
          <p>Upload PDFs to build a knowledge base. The chatbot answers using your documents with semantic and keyword search.</p>
        </div>

        <div className="feature-card">
          <div className="icon-box">🌱</div>
          <h3>Agriculture AI</h3>
          <p>Gemini-powered responses tailored to agriculture: crops, best practices, and your uploaded content.</p>
        </div>

        <div className="feature-card">
          <div className="icon-box">🛡️</div>
          <h3>Grounded answers</h3>
          <p>Answers are grounded in your knowledge base to reduce hallucinations and keep responses relevant.</p>
        </div>
      </div>
    </section>
  );
};

export default Features;
