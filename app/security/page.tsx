export default function SecurityPage() {
  return (
    <main className="security-page">
      <style>{`
        .security-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .security-page a { color: inherit; text-decoration: none; }
        .security-back { color: #72d9ca !important; font-size: 14px; }
        .security-hero { max-width: 900px; margin: 85px auto 45px; }
        .security-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .security-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .security-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .security-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .security-content { max-width: 900px; margin: auto; display: grid; gap: 16px; }
        .security-section {
          padding: 25px;
          border: 1px solid #20464a;
          border-radius: 16px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .security-section h2 { margin: 0 0 12px; font-size: 19px; color: #72d9ca; }
        .security-section p, .security-section li { color: #a0b5ba; font-size: 14px; line-height: 1.9; }
        .security-section ul { padding-left: 20px; }
        .security-note {
          padding: 18px; border: 1px solid #31534d; border-radius: 12px;
          color: #a0b5ba; background: #081a22; font-size: 13px; line-height: 1.8;
        }
        .security-footer {
          max-width: 900px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .security-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .security-page { padding: 25px 5% 20px; }
          .security-hero { margin: 65px auto 35px; }
          .security-section { padding: 20px; }
        }
      `}</style>

      <a className="security-back" href="/">← Back to Home</a>

      <header className="security-hero">
        <span className="security-label">TRUST / SECURITY</span>
        <h1>Our <span>Security.</span></h1>
        <p>
          Security matters at DIMENSION NEXUS.
          Learn about responsible use, account safety
          and how to report a potential security concern.
        </p>
      </header>

      <div className="security-content">
        <section className="security-section">
          <h2>1. Our Approach</h2>
          <p>
            We aim to build and maintain our digital
            services with security and privacy in mind.
            Security practices may evolve as our
            products and infrastructure develop.
          </p>
        </section>

        <section className="security-section">
          <h2>2. Account Safety</h2>
          <p>When account features are available, users should:</p>
          <ul>
            <li>Use a strong, unique password.</li>
            <li>Keep login details private.</li>
            <li>Use available account-protection features.</li>
            <li>Sign out on devices they do not control.</li>
          </ul>
        </section>

        <section className="security-section">
          <h2>3. Responsible Use</h2>
          <p>
            Do not attempt unauthorized access, interfere
            with services, misuse other users' information
            or introduce harmful software or content.
          </p>
        </section>

        <section className="security-section">
          <h2>4. Data and Privacy</h2>
          <p>
            Information handling depends on the features
            and services in use. Please review our
            Privacy Policy to understand what information
            may be collected and how it may be used.
          </p>
          <a href="/privacy" style={{ color: "#72d9ca" }}>
            Read Privacy Policy →
          </a>
        </section>

        <section className="security-section">
          <h2>5. Updates and Improvements</h2>
          <p>
            We may update software, dependencies and
            security practices as needed. No website
            or online service can be guaranteed to be
            completely secure or continuously available.
          </p>
        </section>

        <section className="security-section">
          <h2>6. Report a Security Concern</h2>
          <p>
            If you notice a possible security issue
            involving DIMENSION NEXUS, contact us with
            a clear description. Please do not access,
            change, copy or share anyone else's data.
          </p>
          <a href="/contact" style={{ color: "#72d9ca" }}>
            Contact Us →
          </a>
        </section>

        <div className="security-note">
          This page describes our intended security
          approach, not a certification or guarantee.
          Actual security controls should be documented
          and verified as they are implemented.
        </div>
      </div>

      <footer className="security-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
