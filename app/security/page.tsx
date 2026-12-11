
import Link from "next/link";

const sections = [
  {
    title: "1. Our Approach",
    content: (
      <p>
        We aim to build and maintain our digital services with
        security and privacy in mind. Security practices may
        evolve as our products and infrastructure develop.
      </p>
    ),
  },
  {
    title: "2. Account Safety",
    content: (
      <>
        <p>When account features are available, users should:</p>
        <ul>
          <li>Use a strong, unique password.</li>
          <li>Keep login details private.</li>
          <li>Use available account-protection features.</li>
          <li>Sign out on devices they do not control.</li>
        </ul>
      </>
    ),
  },
  {
    title: "3. Responsible Use",
    content: (
      <p>
        Do not attempt unauthorized access, interfere with
        services, misuse other users' information or introduce
        harmful software or content.
      </p>
    ),
  },
  {
    title: "4. Data and Privacy",
    content: (
      <>
        <p>
          Information handling depends on the features and
          services in use. Please review our Privacy Policy to
          understand what information may be collected and how
          it may be used.
        </p>
        <Link className="security-link" href="/privacy">
          Read Privacy Policy
        </Link>
      </>
    ),
  },
  {
    title: "5. Updates and Improvements",
    content: (
      <p>
        We may update software, dependencies and security
        practices as needed. No website or online service can
        be guaranteed to be completely secure or continuously
        available.
      </p>
    ),
  },
  {
    title: "6. Report a Security Concern",
    content: (
      <>
        <p>
          If you notice a possible security issue involving
          DIMENSION NEXUS, contact us with a clear description.
          Please do not access, change, copy or share anyone
          else's data.
        </p>
        <Link className="security-link" href="/contact">
          Contact Us
        </Link>
      </>
    ),
  },
];

export default function SecurityPage() {
  return (
    <main id="dn-security">
      <style>{`
        #dn-security {
          min-height: 100vh;
          padding: 0 22px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 85% 5%, rgba(16,100,105,.16), transparent 35%),
            #06131b;
          font-family: "DM Sans", Arial, sans-serif;
        }

        #dn-security * {
          box-sizing: border-box;
        }

        #dn-security .security-container {
          width: 100%;
          max-width: 920px;
          margin: 0 auto;
        }

        #dn-security .security-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-security .security-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-security .security-brand {
          color: #a5c2c6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .14em;
          text-align: right;
        }

        #dn-security .security-hero {
          padding: 75px 0 42px;
        }

        #dn-security .security-label {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #67cfc0;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-security .security-label::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-security .security-hero h1 {
          margin: 0;
          color: #f0fbfa;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: clamp(40px, 7vw, 66px);
          line-height: 1.15;
          letter-spacing: -.05em;
          overflow-wrap: anywhere;
        }

        #dn-security .security-hero h1 span {
          color: #38dff5;
        }

        #dn-security .security-hero p {
          max-width: 650px;
          margin: 18px 0 0;
          color: #91aab1;
          font-size: 14px;
          line-height: 1.95;
        }

        #dn-security .security-content {
          display: grid;
          gap: 14px;
        }

        #dn-security .security-section {
          min-width: 0;
          padding: 25px 27px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 14px;
          background: linear-gradient(130deg,#0c292d,#0b2029);
        }

        #dn-security .security-section h2 {
          margin: 0 0 13px;
          color: #72d9ca;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: 18px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        #dn-security .security-section p,
        #dn-security .security-section li {
          color: #a0b5ba;
          font-size: 13px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-security .security-section p {
          margin: 0;
        }

        #dn-security .security-section ul {
          margin: 10px 0 0;
          padding-left: 21px;
        }

        #dn-security .security-section li {
          margin: 6px 0;
          padding-left: 3px;
        }

        #dn-security .security-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 40px;
          margin-top: 15px;
          padding: 0 15px;
          border: 1px solid rgba(56,223,245,.28);
          border-radius: 8px;
          background: rgba(56,223,245,.07);
          color: #9beaf0;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-security .security-note {
          margin-top: 18px;
          padding: 19px 21px;
          border: 1px solid rgba(255,190,100,.23);
          border-radius: 12px;
          background: rgba(255,190,100,.045);
          color: #c5bba7;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-security .security-footer {
          min-height: 95px;
          margin-top: 55px;
          padding: 22px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          border-top: 1px solid rgba(169,220,220,.15);
        }

        #dn-security .security-footer strong {
          color: #d8f5f4;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-security .security-footer span {
          color: #79949c;
          font-size: 11px;
        }

        #dn-security .security-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 600px) {
          #dn-security {
            padding: 0 19px;
          }

          #dn-security .security-topbar {
            min-height: 66px;
          }

          #dn-security .security-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
          }

          #dn-security .security-hero {
            padding: 54px 0 31px;
          }

          #dn-security .security-hero p {
            font-size: 13px;
          }

          #dn-security .security-section {
            padding: 20px;
            border-radius: 12px;
          }

          #dn-security .security-section h2 {
            font-size: 16px;
          }

          #dn-security .security-section p,
          #dn-security .security-section li {
            font-size: 12px;
            line-height: 1.9;
          }

          #dn-security .security-note {
            padding: 16px;
            font-size: 11px;
          }

          #dn-security .security-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="security-container">
        <nav className="security-topbar" aria-label="Page navigation">
          <Link className="security-back" href="/">
            Back to Home
          </Link>
          <span className="security-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="security-hero">
          <div className="security-label">TRUST / SECURITY</div>
          <h1>
            Our <span>Security.</span>
          </h1>
          <p>
            Security matters at DIMENSION NEXUS. Learn about
            responsible use, account safety and how to report
            a potential security concern.
          </p>
        </header>

        <div className="security-content">
          {sections.map((section) => (
            <section className="security-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.content}
            </section>
          ))}
        </div>

        <aside className="security-note">
          This page describes our intended security approach,
          not a certification or guarantee. Actual security
          controls should be documented and verified as they
          are implemented.
        </aside>

        <footer className="security-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
