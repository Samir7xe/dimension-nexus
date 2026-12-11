
import Link from "next/link";

export default function ContactPage() {
  return (
    <main id="dn-contact">
      <style>{`
        #dn-contact {
          --bg: #04131b;
          --panel: #0a2631;
          --text: #f0fbfa;
          --muted: #9bb4b9;
          --cyan: #38dff5;
          --line: rgba(169,220,220,.15);
          min-height: 100vh;
          padding: 0 22px;
          color: var(--text);
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            var(--bg);
          font-family: "DM Sans", sans-serif;
        }

        #dn-contact * {
          box-sizing: border-box;
        }

        #dn-contact .contact-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        #dn-contact .contact-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          border-bottom: 1px solid var(--line);
        }

        #dn-contact .contact-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-contact .contact-back:hover {
          color: var(--cyan);
        }

        #dn-contact .contact-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-contact .contact-hero {
          max-width: 740px;
          padding: 76px 0 44px;
        }

        #dn-contact .contact-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-contact .contact-eyebrow::before {
          content: "";
          width: 23px;
          height: 2px;
          background: var(--cyan);
        }

        #dn-contact .contact-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 65px);
          line-height: 1.15;
          letter-spacing: -.055em;
          overflow-wrap: anywhere;
        }

        #dn-contact .contact-hero h1 span {
          color: var(--cyan);
        }

        #dn-contact .contact-hero p {
          max-width: 590px;
          margin: 19px 0 0;
          color: var(--muted);
          font-size: 14px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-contact .contact-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(250px, .85fr);
          gap: 17px;
          align-items: stretch;
        }

        #dn-contact .contact-card {
          min-width: 0;
          padding: 29px;
          border: 1px solid var(--line);
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(12,43,55,.95), rgba(6,25,35,.97));
        }

        #dn-contact .contact-card-label {
          display: inline-block;
          margin-bottom: 13px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .16em;
        }

        #dn-contact .contact-card h2 {
          margin: 0;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 23px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        #dn-contact .contact-card h2 span {
          color: var(--cyan);
        }

        #dn-contact .contact-card p {
          margin: 13px 0 0;
          color: var(--muted);
          font-size: 13px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-contact .contact-note {
          margin-top: 23px;
          padding: 17px;
          border: 1px solid rgba(56,223,245,.19);
          border-radius: 11px;
          background: rgba(56,223,245,.045);
          color: #a9cbd0;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-contact .contact-side {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 18px;
        }

        #dn-contact .contact-side-card {
          min-width: 0;
          padding: 24px;
          border: 1px solid var(--line);
          border-radius: 15px;
          background: rgba(7,29,39,.8);
        }

        #dn-contact .contact-side-icon {
          width: 43px;
          height: 43px;
          margin-bottom: 17px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 12px;
          background: rgba(56,223,245,.08);
          color: var(--cyan);
          font-size: 19px;
        }

        #dn-contact .contact-side-card h3 {
          margin: 0;
          color: #e9ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 16px;
          line-height: 1.45;
        }

        #dn-contact .contact-side-card p {
          margin: 9px 0 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-contact .contact-footer {
          min-height: 95px;
          margin-top: 58px;
          padding: 22px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          border-top: 1px solid var(--line);
        }

        #dn-contact .contact-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-contact .contact-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-contact .contact-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 700px) {
          #dn-contact {
            padding: 0 19px;
          }

          #dn-contact .contact-topbar {
            min-height: 66px;
          }

          #dn-contact .contact-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-contact .contact-hero {
            padding: 54px 0 32px;
          }

          #dn-contact .contact-hero p {
            margin-top: 14px;
            font-size: 13px;
          }

          #dn-contact .contact-layout {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          #dn-contact .contact-card {
            padding: 22px;
          }

          #dn-contact .contact-card h2 {
            font-size: 21px;
          }

          #dn-contact .contact-card p {
            font-size: 12px;
          }

          #dn-contact .contact-side {
            gap: 13px;
          }

          #dn-contact .contact-side-card {
            padding: 21px;
          }

          #dn-contact .contact-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="contact-container">
        <nav className="contact-topbar" aria-label="Page navigation">
          <Link className="contact-back" href="/">
            Back to Home
          </Link>
          <span className="contact-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="contact-hero">
          <div className="contact-eyebrow">
            GET IN TOUCH / CONTACT
          </div>

          <h1>
            Let's Start a
            <br />
            <span>Conversation.</span>
          </h1>

          <p>
            Have a question, suggestion or feedback about
            DIMENSION NEXUS? We welcome your thoughts.
            Find information about our support channels below.
          </p>
        </header>

        <section className="contact-layout" aria-label="Contact information">
          <article className="contact-card">
            <span className="contact-card-label">
              OFFICIAL CONTACT
            </span>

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
              configured. We do not display unverified contact
              information.
            </div>
          </article>

          <div className="contact-side">
            <article className="contact-side-card">
              <div className="contact-side-icon" aria-hidden="true">
                ?
              </div>
              <h3>Need Help?</h3>
              <p>
                Visit the Help Center for platform guidance
                and answers to common questions.
              </p>
              <Link
                href="/help"
                style={{
                  display: "inline-flex",
                  marginTop: 15,
                  color: "#38dff5",
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                Open Help Center
              </Link>
            </article>

            <article className="contact-side-card">
              <div className="contact-side-icon" aria-hidden="true">
                ◷
              </div>
              <h3>Platform Updates</h3>
              <p>
                Read official announcements and important
                platform news on the Updates page.
              </p>
              <Link
                href="/updates"
                style={{
                  display: "inline-flex",
                  marginTop: 15,
                  color: "#38dff5",
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                View Latest Updates
              </Link>
            </article>
          </div>
        </section>

        <footer className="contact-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
