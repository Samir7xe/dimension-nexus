export default function TermsPage() {
  return (
    <main className="terms-page">
      <style>{`
        .terms-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .terms-page a { color: inherit; text-decoration: none; }
        .terms-back { color: #72d9ca !important; font-size: 14px; }
        .terms-hero { max-width: 900px; margin: 85px auto 45px; }
        .terms-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .terms-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .terms-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .terms-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .terms-content { max-width: 900px; margin: auto; display: grid; gap: 16px; }
        .terms-section {
          padding: 25px;
          border: 1px solid #20464a;
          border-radius: 16px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .terms-section h2 { margin: 0 0 12px; font-size: 19px; color: #72d9ca; }
        .terms-section p, .terms-section li { color: #a0b5ba; font-size: 14px; line-height: 1.9; }
        .terms-section ul { padding-left: 20px; }
        .terms-note {
          padding: 18px; border: 1px solid #31534d; border-radius: 12px;
          color: #a0b5ba; background: #081a22; font-size: 13px; line-height: 1.8;
        }
        .terms-footer {
          max-width: 900px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .terms-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .terms-page { padding: 25px 5% 20px; }
          .terms-hero { margin: 65px auto 35px; }
          .terms-section { padding: 20px; }
        }
      `}</style>

      <a className="terms-back" href="/">← Back to Home</a>

      <header className="terms-hero">
        <span className="terms-label">LEGAL / TERMS</span>
        <h1>Terms &amp; <span>Conditions.</span></h1>
        <p>
          These terms describe the general conditions
          for accessing and using DIMENSION NEXUS
          websites, products and digital services.
        </p>
      </header>

      <div className="terms-content">
        <section className="terms-section">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using our website, you agree
            to follow these terms and applicable laws.
            If you do not agree, please do not use the service.
          </p>
        </section>

        <section className="terms-section">
          <h2>2. Use of Services</h2>
          <p>You agree to use our services responsibly. You must not:</p>
          <ul>
            <li>Use our services for unlawful purposes.</li>
            <li>Attempt unauthorized access to systems or accounts.</li>
            <li>Disrupt, damage or interfere with website operations.</li>
            <li>Upload malicious code or harmful content.</li>
            <li>Misuse another person's information or content.</li>
          </ul>
        </section>

        <section className="terms-section">
          <h2>3. Intellectual Property</h2>
          <p>
            Unless otherwise stated, the website design,
            branding, original content and materials
            provided by DIMENSION NEXUS belong to their
            respective owners. You may not reproduce or
            redistribute protected materials without permission.
          </p>
        </section>

        <section className="terms-section">
          <h2>4. Third-Party Services and Links</h2>
          <p>
            Our website may link to external websites or
            use third-party services. We do not control
            their content, availability or separate terms.
          </p>
        </section>

        <section className="terms-section">
          <h2>5. Product Availability</h2>
          <p>
            Features and products may change, be updated,
            temporarily unavailable or discontinued.
            Availability may differ by device or region.
          </p>
        </section>

        <section className="terms-section">
          <h2>6. Disclaimer</h2>
          <p>
            Services are provided on an availability basis.
            To the extent permitted by law, we do not
            guarantee uninterrupted access or that every
            feature will always be error-free.
          </p>
        </section>

        <section className="terms-section">
          <h2>7. Limitation of Liability</h2>
          <p>
            To the extent permitted by applicable law,
            DIMENSION NEXUS will not be responsible for
            indirect or unexpected losses arising from
            use of the website or services.
          </p>
        </section>

        <section className="terms-section">
          <h2>8. Changes to These Terms</h2>
          <p>
            We may revise these terms when our services
            or legal requirements change. Updated terms
            will be published on this page.
          </p>
        </section>

        <section className="terms-section">
          <h2>9. Governing Law</h2>
          <p>
            These terms are subject to applicable laws.
            Any governing-law and dispute-resolution
            provisions will be finalized before public launch.
          </p>
        </section>

        <section className="terms-section">
          <h2>10. Contact</h2>
          <p>
            For questions about these terms, visit our
            Contact page.
          </p>
          <a href="/contact" style={{ color: "#72d9ca" }}>
            Visit Contact Page →
          </a>
        </section>

        <div className="terms-note">
          This is an initial terms draft, not a substitute
          for legal review. It must be checked against the
          actual services, applicable laws and business
          arrangements before publication.
        </div>
      </div>

      <footer className="terms-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
