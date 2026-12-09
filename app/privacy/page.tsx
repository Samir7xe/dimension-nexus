export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <style>{`
        .privacy-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%),
            #06131b;
          font-family: Arial, sans-serif;
        }
        .privacy-page a {
          color: inherit;
          text-decoration: none;
        }
        .privacy-back {
          color: #72d9ca !important;
          font-size: 14px;
        }
        .privacy-hero {
          max-width: 900px;
          margin: 85px auto 45px;
        }
        .privacy-label {
          color: #67cfc0;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .22em;
        }
        .privacy-hero h1 {
          font-size: clamp(42px, 8vw, 72px);
          letter-spacing: -.06em;
          margin: 18px 0;
        }
        .privacy-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .privacy-hero p {
          max-width: 650px;
          color: #91aab1;
          font-size: 14px;
          line-height: 1.9;
        }
        .privacy-content {
          max-width: 900px;
          margin: auto;
          display: grid;
          gap: 16px;
        }
        .privacy-section {
          padding: 25px;
          border: 1px solid #20464a;
          border-radius: 16px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .privacy-section h2 {
          margin: 0 0 12px;
          font-size: 19px;
          color: #72d9ca;
        }
        .privacy-section p,
        .privacy-section li {
          color: #a0b5ba;
          font-size: 14px;
          line-height: 1.9;
        }
        .privacy-section ul {
          padding-left: 20px;
        }
        .privacy-note {
          padding: 18px;
          border: 1px solid #31534d;
          border-radius: 12px;
          color: #a0b5ba;
          background: #081a22;
          font-size: 13px;
          line-height: 1.8;
        }
        .privacy-footer {
          max-width: 900px;
          margin: 65px auto 0;
          padding-top: 22px;
          border-top: 1px solid #1d3b43;
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          color: #79949c;
          font-size: 12px;
        }
        .privacy-footer strong {
          color: #68d4c7;
        }
        @media(max-width:600px) {
          .privacy-page { padding: 25px 5% 20px; }
          .privacy-hero { margin: 65px auto 35px; }
          .privacy-section { padding: 20px; }
        }
      `}</style>

      <a className="privacy-back" href="/">← Back to Home</a>

      <header className="privacy-hero">
        <span className="privacy-label">LEGAL / PRIVACY</span>
        <h1>
          Privacy <span>Policy.</span>
        </h1>
        <p>
          This page explains how DIMENSION NEXUS may
          handle information when visitors use our
          website and digital products.
        </p>
      </header>

      <div className="privacy-content">
        <section className="privacy-section">
          <h2>1. Introduction</h2>
          <p>
            DIMENSION NEXUS respects visitor privacy.
            This policy describes the general principles
            that apply to information handled through
            our website and services.
          </p>
        </section>

        <section className="privacy-section">
          <h2>2. Information We May Collect</h2>
          <p>
            Depending on the features used, information
            may include:
          </p>
          <ul>
            <li>Information you voluntarily provide.</li>
            <li>Basic device and browser information.</li>
            <li>Website usage and diagnostic information.</li>
            <li>Information needed to provide a requested feature.</li>
          </ul>
          <p>
            The exact information collected depends on
            which services are active.
          </p>
        </section>

        <section className="privacy-section">
          <h2>3. How Information May Be Used</h2>
          <ul>
            <li>To operate and maintain our services.</li>
            <li>To improve website performance and usability.</li>
            <li>To respond to support requests.</li>
            <li>To protect the website against misuse.</li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>4. Cookies and Similar Technologies</h2>
          <p>
            Our website or third-party services may use
            cookies or similar technologies for essential
            functions, preferences, analytics or advertising.
            Availability depends on the services enabled.
          </p>
        </section>

        <section className="privacy-section">
          <h2>5. Third-Party Services</h2>
          <p>
            Some features may rely on third-party
            providers, such as hosting, analytics or
            advertising services. Those providers may
            process information under their own privacy
            policies and terms.
          </p>
        </section>

        <section className="privacy-section">
          <h2>6. Data Security</h2>
          <p>
            We aim to use reasonable safeguards to protect
            information. However, no website or online
            transmission can be guaranteed completely
            secure.
          </p>
        </section>

        <section className="privacy-section">
          <h2>7. Your Choices and Rights</h2>
          <p>
            Depending on applicable law, you may have
            rights to request access, correction or
            deletion of certain personal information.
            You may also control cookies through your
            browser settings.
          </p>
        </section>

        <section className="privacy-section">
          <h2>8. Children's Privacy</h2>
          <p>
            Our services are not intended to knowingly
            collect personal information from children
            without appropriate consent where required
            by law.
          </p>
        </section>

        <section className="privacy-section">
          <h2>9. Policy Updates</h2>
          <p>
            This policy may be updated when our website,
            products or legal requirements change.
            Updated content will be published on this page.
          </p>
        </section>

        <section className="privacy-section">
          <h2>10. Contact</h2>
          <p>
            For privacy-related questions, use the
            official contact information published on
            our Contact page.
          </p>
          <a href="/contact" style={{ color: "#72d9ca" }}>
            Visit Contact Page →
          </a>
        </section>

        <div className="privacy-note">
          Important: This is an initial policy draft.
          Before public launch, it must be checked against
          the website's actual data collection, cookies,
          analytics, advertising and storage configuration.
        </div>
      </div>

      <footer className="privacy-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
