
import Link from "next/link";

const sections = [
  {
    title: "1. Introduction",
    content: (
      <p>
        DIMENSION NEXUS respects visitor privacy. This policy
        describes the general principles that apply to
        information handled through our website and services.
      </p>
    ),
  },
  {
    title: "2. Information We May Collect",
    content: (
      <>
        <p>Depending on the features used, information may include:</p>
        <ul>
          <li>Information you voluntarily provide.</li>
          <li>Basic device and browser information.</li>
          <li>Website usage and diagnostic information.</li>
          <li>Information needed to provide a requested feature.</li>
        </ul>
        <p>
          The exact information collected depends on which
          services are active.
        </p>
      </>
    ),
  },
  {
    title: "3. How Information May Be Used",
    content: (
      <ul>
        <li>To operate and maintain our services.</li>
        <li>To improve website performance and usability.</li>
        <li>To respond to support requests.</li>
        <li>To protect the website against misuse.</li>
      </ul>
    ),
  },
  {
    title: "4. Cookies and Similar Technologies",
    content: (
      <p>
        Our website or third-party services may use cookies
        or similar technologies for essential functions,
        preferences, analytics or advertising. Availability
        depends on the services enabled.
      </p>
    ),
  },
  {
    title: "5. Third-Party Services",
    content: (
      <p>
        Some features may rely on third-party providers, such
        as hosting, analytics or advertising services. Those
        providers may process information under their own
        privacy policies and terms.
      </p>
    ),
  },
  {
    title: "6. Data Security",
    content: (
      <p>
        We aim to use reasonable safeguards to protect
        information. However, no website or online
        transmission can be guaranteed completely secure.
      </p>
    ),
  },
  {
    title: "7. Your Choices and Rights",
    content: (
      <p>
        Depending on applicable law, you may have rights to
        request access, correction or deletion of certain
        personal information. You may also control cookies
        through your browser settings.
      </p>
    ),
  },
  {
    title: "8. Children's Privacy",
    content: (
      <p>
        Our services are not intended to knowingly collect
        personal information from children without
        appropriate consent where required by law.
      </p>
    ),
  },
  {
    title: "9. Policy Updates",
    content: (
      <p>
        This policy may be updated when our website, products
        or legal requirements change. Updated content will be
        published on this page.
      </p>
    ),
  },
  {
    title: "10. Contact",
    content: (
      <>
        <p>
          For privacy-related questions, use the official
          contact information published on our Contact page.
        </p>
        <Link className="privacy-contact-link" href="/contact">
          Visit Contact Page
        </Link>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main id="dn-privacy">
      <style>{`
        #dn-privacy {
          min-height: 100vh;
          padding: 0 22px;
          color: #f0fbfa;
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            #04131b;
          font-family: "DM Sans", sans-serif;
        }

        #dn-privacy * {
          box-sizing: border-box;
        }

        #dn-privacy .privacy-container {
          width: 100%;
          max-width: 920px;
          margin: 0 auto;
        }

        #dn-privacy .privacy-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-privacy .privacy-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-privacy .privacy-back:hover,
        #dn-privacy .privacy-footer a:hover {
          color: #38dff5;
        }

        #dn-privacy .privacy-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-privacy .privacy-hero {
          padding: 75px 0 42px;
        }

        #dn-privacy .privacy-label {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-privacy .privacy-label::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-privacy .privacy-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(39px, 7vw, 65px);
          line-height: 1.15;
          letter-spacing: -.055em;
          overflow-wrap: anywhere;
        }

        #dn-privacy .privacy-hero h1 span {
          color: #38dff5;
        }

        #dn-privacy .privacy-hero p {
          max-width: 650px;
          margin: 18px 0 0;
          color: #9bb4b9;
          font-size: 14px;
          line-height: 1.95;
        }

        #dn-privacy .privacy-content {
          display: grid;
          gap: 14px;
        }

        #dn-privacy .privacy-section {
          min-width: 0;
          padding: 25px 27px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 14px;
          background: linear-gradient(135deg, rgba(12,43,55,.94), rgba(6,25,35,.96));
        }

        #dn-privacy .privacy-section h2 {
          margin: 0 0 13px;
          color: #72d9ca;
          font-family: "Space Grotesk", sans-serif;
          font-size: 18px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        #dn-privacy .privacy-section p,
        #dn-privacy .privacy-section li {
          color: #a0b5ba;
          font-size: 13px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-privacy .privacy-section p {
          margin: 0 0 10px;
        }

        #dn-privacy .privacy-section p:last-child {
          margin-bottom: 0;
        }

        #dn-privacy .privacy-section ul {
          margin: 8px 0 12px;
          padding-left: 21px;
        }

        #dn-privacy .privacy-section li {
          padding-left: 3px;
          margin: 5px 0;
        }

        #dn-privacy .privacy-contact-link {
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

        #dn-privacy .privacy-contact-link:hover {
          background: rgba(56,223,245,.14);
        }

        #dn-privacy .privacy-note {
          margin-top: 18px;
          padding: 19px 21px;
          border: 1px solid rgba(255,190,100,.23);
          border-radius: 12px;
          background: rgba(255,190,100,.045);
          color: #c5bba7;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-privacy .privacy-note strong {
          color: #f0d19b;
        }

        #dn-privacy .privacy-footer {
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

        #dn-privacy .privacy-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-privacy .privacy-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-privacy .privacy-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 600px) {
          #dn-privacy {
            padding: 0 19px;
          }

          #dn-privacy .privacy-topbar {
            min-height: 66px;
          }

          #dn-privacy .privacy-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-privacy .privacy-hero {
            padding: 54px 0 31px;
          }

          #dn-privacy .privacy-hero p {
            font-size: 13px;
          }

          #dn-privacy .privacy-section {
            padding: 20px;
            border-radius: 12px;
          }

          #dn-privacy .privacy-section h2 {
            font-size: 16px;
          }

          #dn-privacy .privacy-section p,
          #dn-privacy .privacy-section li {
            font-size: 12px;
            line-height: 1.9;
          }

          #dn-privacy .privacy-note {
            padding: 16px;
            font-size: 11px;
          }

          #dn-privacy .privacy-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="privacy-container">
        <nav className="privacy-topbar" aria-label="Page navigation">
          <Link className="privacy-back" href="/">
            Back to Home
          </Link>
          <span className="privacy-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="privacy-hero">
          <div className="privacy-label">LEGAL / PRIVACY</div>
          <h1>
            Privacy <span>Policy.</span>
          </h1>
          <p>
            This page explains how DIMENSION NEXUS may handle
            information when visitors use our website and
            digital products.
          </p>
        </header>

        <div className="privacy-content">
          {sections.map((section) => (
            <section className="privacy-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.content}
            </section>
          ))}
        </div>

        <aside className="privacy-note">
          <strong>Important:</strong> This is an initial policy
          draft. Before public launch, it must be checked against
          the website's actual data collection, cookies, analytics,
          advertising and storage configuration.
        </aside>

        <footer className="privacy-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
