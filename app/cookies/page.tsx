
import Link from "next/link";

const sections = [
  {
    title: "1. What Are Cookies?",
    content: (
      <p>
        Cookies are small text files that websites may store on
        your device. They can help a website remember preferences
        and understand how its pages are used.
      </p>
    ),
  },
  {
    title: "2. How We May Use Cookies",
    content: (
      <>
        <p>
          Depending on the features enabled on our website,
          cookies or similar technologies may be used to:
        </p>
        <ul>
          <li>Remember language or display preferences.</li>
          <li>Support essential website functionality.</li>
          <li>Understand website traffic and performance.</li>
          <li>Help protect the website against misuse.</li>
        </ul>
      </>
    ),
  },
  {
    title: "3. Types of Cookies",
    content: (
      <p>
        Cookies may include essential cookies, preference cookies,
        analytics cookies and advertising cookies. The types
        actually used depend on the services enabled on this website.
      </p>
    ),
  },
  {
    title: "4. Third-Party Cookies",
    content: (
      <p>
        Some external services, such as analytics providers,
        embedded content providers or advertising partners, may
        use their own cookies or similar technologies. Their use
        is governed by their respective policies.
      </p>
    ),
  },
  {
    title: "5. Managing Cookies",
    content: (
      <p>
        Most browsers allow you to view, block or delete cookies
        through their settings. Blocking certain cookies may
        affect how some website features work.
      </p>
    ),
  },
  {
    title: "6. Consent and Your Choices",
    content: (
      <p>
        Where applicable law requires consent for non-essential
        cookies, those cookies should only be used after the
        required consent has been obtained. You may also be able
        to change your choices later.
      </p>
    ),
  },
  {
    title: "7. Changes to This Policy",
    content: (
      <p>
        We may update this policy when our website, technologies
        or legal requirements change. The latest version will
        be published here.
      </p>
    ),
  },
  {
    title: "8. Contact",
    content: (
      <>
        <p>
          If you have questions about this Cookie Policy,
          please visit our Contact page.
        </p>
        <Link className="cookies-contact" href="/contact">
          Visit Contact Page
        </Link>
      </>
    ),
  },
];

export default function CookiesPage() {
  return (
    <main id="dn-cookies">
      <style>{`
        #dn-cookies {
          min-height: 100vh;
          padding: 0 22px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 85% 5%, rgba(16,100,105,.16), transparent 35%),
            #06131b;
          font-family: "DM Sans", Arial, sans-serif;
        }

        #dn-cookies * {
          box-sizing: border-box;
        }

        #dn-cookies .cookies-container {
          width: 100%;
          max-width: 920px;
          margin: 0 auto;
        }

        #dn-cookies .cookies-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-cookies .cookies-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-cookies .cookies-brand {
          color: #a5c2c6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .14em;
          text-align: right;
        }

        #dn-cookies .cookies-hero {
          padding: 75px 0 42px;
        }

        #dn-cookies .cookies-label {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #67cfc0;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-cookies .cookies-label::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-cookies .cookies-hero h1 {
          margin: 0;
          color: #f0fbfa;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: clamp(40px, 7vw, 66px);
          line-height: 1.15;
          letter-spacing: -.05em;
          overflow-wrap: anywhere;
        }

        #dn-cookies .cookies-hero h1 span {
          color: #38dff5;
        }

        #dn-cookies .cookies-hero p {
          max-width: 650px;
          margin: 18px 0 0;
          color: #91aab1;
          font-size: 14px;
          line-height: 1.95;
        }

        #dn-cookies .cookies-content {
          display: grid;
          gap: 14px;
        }

        #dn-cookies .cookies-section {
          min-width: 0;
          padding: 25px 27px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 14px;
          background: linear-gradient(130deg,#0c292d,#0b2029);
        }

        #dn-cookies .cookies-section h2 {
          margin: 0 0 13px;
          color: #72d9ca;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: 18px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        #dn-cookies .cookies-section p,
        #dn-cookies .cookies-section li {
          color: #a0b5ba;
          font-size: 13px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-cookies .cookies-section p {
          margin: 0;
        }

        #dn-cookies .cookies-section ul {
          margin: 10px 0 0;
          padding-left: 21px;
        }

        #dn-cookies .cookies-section li {
          margin: 6px 0;
          padding-left: 3px;
        }

        #dn-cookies .cookies-contact {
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

        #dn-cookies .cookies-note {
          margin-top: 18px;
          padding: 19px 21px;
          border: 1px solid rgba(255,190,100,.23);
          border-radius: 12px;
          background: rgba(255,190,100,.045);
          color: #c5bba7;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-cookies .cookies-footer {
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

        #dn-cookies .cookies-footer strong {
          color: #d8f5f4;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-cookies .cookies-footer span {
          color: #79949c;
          font-size: 11px;
        }

        #dn-cookies .cookies-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 600px) {
          #dn-cookies {
            padding: 0 19px;
          }

          #dn-cookies .cookies-topbar {
            min-height: 66px;
          }

          #dn-cookies .cookies-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
          }

          #dn-cookies .cookies-hero {
            padding: 54px 0 31px;
          }

          #dn-cookies .cookies-hero p {
            font-size: 13px;
          }

          #dn-cookies .cookies-section {
            padding: 20px;
            border-radius: 12px;
          }

          #dn-cookies .cookies-section h2 {
            font-size: 16px;
          }

          #dn-cookies .cookies-section p,
          #dn-cookies .cookies-section li {
            font-size: 12px;
            line-height: 1.9;
          }

          #dn-cookies .cookies-note {
            padding: 16px;
            font-size: 11px;
          }

          #dn-cookies .cookies-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="cookies-container">
        <nav className="cookies-topbar" aria-label="Page navigation">
          <Link className="cookies-back" href="/">
            Back to Home
          </Link>
          <span className="cookies-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="cookies-hero">
          <div className="cookies-label">LEGAL / PRIVACY</div>
          <h1>
            Cookie <span>Policy.</span>
          </h1>
          <p>
            Learn how cookies and similar technologies may be
            used when you visit DIMENSION NEXUS websites and
            digital services.
          </p>
        </header>

        <div className="cookies-content">
          {sections.map((section) => (
            <section className="cookies-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.content}
            </section>
          ))}
        </div>

        <aside className="cookies-note">
          This is an initial policy draft. Before public launch,
          verify which cookies, analytics tools, advertising
          services and storage technologies the website actually
          uses. Add a suitable consent mechanism where legally
          required.
        </aside>

        <footer className="cookies-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
ki
