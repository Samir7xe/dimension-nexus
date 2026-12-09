export default function SupportPage() {
  return (
    <main className="support-page">
      <style>{`
        .support-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .support-page a { color: inherit; text-decoration: none; }
        .support-back { color: #72d9ca !important; font-size: 14px; }
        .support-hero { max-width: 900px; margin: 85px auto 45px; }
        .support-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .support-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .support-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .support-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .support-content { max-width: 900px; margin: auto; display: grid; gap: 16px; }
        .support-card {
          padding: 25px;
          border: 1px solid #20464a;
          border-radius: 16px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .support-card h2 { margin: 0 0 12px; font-size: 19px; color: #72d9ca; }
        .support-card p { color: #a0b5ba; font-size: 14px; line-height: 1.9; }
        .support-link {
          display: inline-block; margin-top: 8px; padding: 11px 16px;
          border: 1px solid #398f85; border-radius: 10px;
          color: #8ce5d6 !important; font-size: 13px; font-weight: 700;
        }
        .support-footer {
          max-width: 900px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .support-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .support-page { padding: 25px 5% 20px; }
          .support-hero { margin: 65px auto 35px; }
          .support-card { padding: 20px; }
        }
      `}</style>

      <a className="support-back" href="/">← Back to Home</a>

      <header className="support-hero">
        <span className="support-label">HELP / SUPPORT</span>
        <h1>We're Here to <span>Help.</span></h1>
        <p>
          Find help with DIMENSION NEXUS products,
          report an issue or explore our support resources.
        </p>
      </header>

      <div className="support-content">
        <section className="support-card">
          <h2>Product Help</h2>
          <p>
            Need help using one of our applications?
            Visit the Help page for available guidance
            and product information.
          </p>
          <a className="support-link" href="/help">Visit Help Center ↗</a>
        </section>

        <section className="support-card">
          <h2>Report a Problem</h2>
          <p>
            Found a broken page, unexpected behavior
            or another issue? Send us a message with
            a description of the problem.
          </p>
          <a className="support-link" href="/contact">Contact Us ↗</a>
        </section>

        <section className="support-card">
          <h2>Product Updates</h2>
          <p>
            Check the latest announcements and
            development updates for our products.
          </p>
          <a className="support-link" href="/updates">View What's New ↗</a>
        </section>

        <section className="support-card">
          <h2>Security Concerns</h2>
          <p>
            If you notice a possible security issue,
            please review our security information
            and contact us responsibly.
          </p>
          <a className="support-link" href="/security">Security Information ↗</a>
        </section>

        <section className="support-card">
          <h2>Privacy and Legal</h2>
          <p>
            Read our policies to understand the
            general terms and privacy information
            for using this website.
          </p>
          <a className="support-link" href="/privacy">Privacy Policy ↗</a>
        </section>
      </div>

      <footer className="support-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
