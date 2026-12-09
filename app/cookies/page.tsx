export default function CookiesPage() {
  return (
    <main className="cookies-page">
      <style>{`
        .cookies-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .cookies-page a { color: inherit; text-decoration: none; }
        .cookies-back { color: #72d9ca !important; font-size: 14px; }
        .cookies-hero { max-width: 900px; margin: 85px auto 45px; }
        .cookies-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .cookies-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .cookies-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .cookies-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .cookies-content { max-width: 900px; margin: auto; display: grid; gap: 16px; }
        .cookies-section {
          padding: 25px;
          border: 1px solid #20464a;
          border-radius: 16px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .cookies-section h2 { margin: 0 0 12px; font-size: 19px; color: #72d9ca; }
        .cookies-section p, .cookies-section li { color: #a0b5ba; font-size: 14px; line-height: 1.9; }
        .cookies-section ul { padding-left: 20px; }
        .cookies-note {
          padding: 18px; border: 1px solid #31534d; border-radius: 12px;
          color: #a0b5ba; background: #081a22; font-size: 13px; line-height: 1.8;
        }
        .cookies-footer {
          max-width: 900px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .cookies-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .cookies-page { padding: 25px 5% 20px; }
          .cookies-hero { margin: 65px auto 35px; }
          .cookies-section { padding: 20px; }
        }
      `}</style>

      <a className="cookies-back" href="/">← Back to Home</a>

      <header className="cookies-hero">
        <span className="cookies-label">LEGAL / PRIVACY</span>
        <h1>Cookie <span>Policy.</span></h1>
        <p>
          Learn how cookies and similar technologies
          may be used when you visit DIMENSION NEXUS
          websites and digital services.
        </p>
      </header>

      <div className="cookies-content">
        <section className="cookies-section">
          <h2>1. What Are Cookies?</h2>
          <p>
            Cookies are small text files that websites
            may store on your device. They can help a
            website remember preferences and understand
            how its pages are used.
          </p>
        </section>

        <section className="cookies-section">
          <h2>2. How We May Use Cookies</h2>
          <p>
            Depending on the features enabled on our
            website, cookies or similar technologies
            may be used to:
          </p>
          <ul>
            <li>Remember language or display preferences.</li>
            <li>Support essential website functionality.</li>
            <li>Understand website traffic and performance.</li>
            <li>Help protect the website against misuse.</li>
          </ul>
        </section>

        <section className="cookies-section">
          <h2>3. Types of Cookies</h2>
          <p>
            Cookies may include essential cookies,
            preference cookies, analytics cookies and
            advertising cookies. The types actually
            used depend on the services enabled on
            this website.
          </p>
        </section>

        <section className="cookies-section">
          <h2>4. Third-Party Cookies</h2>
          <p>
            Some external services, such as analytics
            providers, embedded content providers or
            advertising partners, may use their own
            cookies or similar technologies. Their use
            is governed by their respective policies.
          </p>
        </section>

        <section className="cookies-section">
          <h2>5. Managing Cookies</h2>
          <p>
            Most browsers allow you to view, block or
            delete cookies through their settings.
            Blocking certain cookies may affect how
            some website features work.
          </p>
        </section>

        <section className="cookies-section">
          <h2>6. Consent and Your Choices</h2>
          <p>
            Where applicable law requires consent for
            non-essential cookies, those cookies should
            only be used after the required consent
            has been obtained. You may also be able
            to change your choices later.
          </p>
        </section>

        <section className="cookies-section">
          <h2>7. Changes to This Policy</h2>
          <p>
            We may update this policy when our website,
            technologies or legal requirements change.
            The latest version will be published here.
          </p>
        </section>

        <section className="cookies-section">
          <h2>8. Contact</h2>
          <p>
            If you have questions about this Cookie
            Policy, please visit our Contact page.
          </p>
          <a href="/contact" style={{ color: "#72d9ca" }}>
            Visit Contact Page →
          </a>
        </section>

        <div className="cookies-note">
          This is an initial policy draft. Before public
          launch, verify which cookies, analytics tools,
          advertising services and storage technologies
          the website actually uses. Add a suitable
          consent mechanism where legally required.
        </div>
      </div>

      <footer className="cookies-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
