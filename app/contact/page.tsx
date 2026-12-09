export default function ContactPage() {
  return (
    <main className="contact-page">
      <style>{`
        .contact-page {
          min-height: 100vh;
          padding: 30px 7% 25px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 80% 10%, #103b3c 0%, transparent 35%),
            #06131b;
          font-family: Arial, sans-serif;
        }
        .contact-page a {
          color: inherit;
          text-decoration: none;
        }
        .contact-back {
          color: #72d9ca !important;
          font-size: 14px;
        }
        .contact-hero {
          max-width: 850px;
          margin: 100px auto 55px;
        }
        .contact-eyebrow {
          color: #67cfc0;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .22em;
        }
        .contact-hero h1 {
          font-size: clamp(43px, 8vw, 76px);
          letter-spacing: -.06em;
          margin: 20px 0;
        }
        .contact-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .contact-hero p {
          max-width: 580px;
          color: #91aab1;
          line-height: 1.9;
          font-size: 15px;
        }
        .contact-card {
          max-width: 850px;
          margin: auto;
          padding: 30px;
          border: 1px solid #24534f;
          border-radius: 18px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .contact-card h2 {
          font-size: 24px;
          margin: 0 0 12px;
        }
        .contact-card h2 span {
          color: #65d1c3;
        }
        .contact-card p {
          color: #91aab1;
          font-size: 14px;
          line-height: 1.9;
        }
        .contact-note {
          margin-top: 25px;
          padding: 18px;
          border-radius: 12px;
          border: 1px solid #1d3b43;
          background: #081a22;
          color: #91aab1;
          font-size: 13px;
          line-height: 1.8;
        }
        .contact-footer {
          max-width: 850px;
          margin: 75px auto 0;
          padding-top: 22px;
          border-top: 1px solid #1d3b43;
          color: #79949c;
          font-size: 12px;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .contact-footer strong {
          color: #68d4c7;
        }
        @media(max-width:600px) {
          .contact-page { padding: 25px 5% 20px; }
          .contact-hero { margin: 75px auto 45px; }
          .contact-card { padding: 22px; }
        }
      `}</style>

      <a className="contact-back" href="/">← Back to Home</a>

      <header className="contact-hero">
        <span className="contact-eyebrow">GET IN TOUCH / CONTACT</span>
        <h1>
          Let's Start a
          <br />
          <span>Conversation.</span>
        </h1>
        <p>
          Have a question, suggestion or feedback about
          DIMENSION NEXUS? We welcome your thoughts.
        </p>
      </header>

      <section className="contact-card">
        <h2>
          Contact <span>Information.</span>
        </h2>
        <p>
          For questions about our website, products or
          services, please use the official support
          contact details published by DIMENSION NEXUS.
        </p>

        <div className="contact-note">
          Official support email and additional contact
          channels will be published here after they are
          configured.
        </div>
      </section>

      <footer className="contact-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
