
import Link from "next/link";

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: (
      <p>
        By accessing or using our website, you agree to follow
        these terms and applicable laws. If you do not agree,
        please do not use the service.
      </p>
    ),
  },
  {
    title: "2. Use of Services",
    body: (
      <>
        <p>You agree to use our services responsibly. You must not:</p>
        <ul>
          <li>Use our services for unlawful purposes.</li>
          <li>Attempt unauthorized access to systems or accounts.</li>
          <li>Disrupt, damage or interfere with website operations.</li>
          <li>Upload malicious code or harmful content.</li>
          <li>Misuse another person's information or content.</li>
        </ul>
      </>
    ),
  },
  {
    title: "3. Intellectual Property",
    body: (
      <p>
        Unless otherwise stated, the website design, branding,
        original content and materials provided by DIMENSION
        NEXUS belong to their respective owners. You may not
        reproduce or redistribute protected materials without
        permission.
      </p>
    ),
  },
  {
    title: "4. Third-Party Services and Links",
    body: (
      <p>
        Our website may link to external websites or use
        third-party services. We do not control their content,
        availability or separate terms.
      </p>
    ),
  },
  {
    title: "5. Product Availability",
    body: (
      <p>
        Features and products may change, be updated,
        temporarily unavailable or discontinued. Availability
        may differ by device or region.
      </p>
    ),
  },
  {
    title: "6. Disclaimer",
    body: (
      <p>
        Services are provided on an availability basis. To the
        extent permitted by law, we do not guarantee
        uninterrupted access or that every feature will always
        be error-free.
      </p>
    ),
  },
  {
    title: "7. Limitation of Liability",
    body: (
      <p>
        To the extent permitted by applicable law, DIMENSION
        NEXUS will not be responsible for indirect or unexpected
        losses arising from use of the website or services.
      </p>
    ),
  },
  {
    title: "8. Changes to These Terms",
    body: (
      <p>
        We may revise these terms when our services or legal
        requirements change. Updated terms will be published
        on this page.
      </p>
    ),
  },
  {
    title: "9. Governing Law",
    body: (
      <p>
        These terms are subject to applicable laws. Any
        governing-law and dispute-resolution provisions will
        be finalized before public launch.
      </p>
    ),
  },
  {
    title: "10. Contact",
    body: (
      <>
        <p>For questions about these terms, visit our Contact page.</p>
        <Link className="terms-contact-link" href="/contact">
          Visit Contact Page
        </Link>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <main id="dn-terms">
      <style>{`
        #dn-terms {
          min-height: 100vh;
          padding: 0 22px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 85% 5%, rgba(16,100,105,.16), transparent 35%),
            #06131b;
          font-family: "DM Sans", Arial, sans-serif;
        }

        #dn-terms * {
          box-sizing: border-box;
        }

        #dn-terms .terms-container {
          width: 100%;
          max-width: 920px;
          margin: 0 auto;
        }

        #dn-terms .terms-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-terms .terms-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-terms .terms-brand {
          color: #a5c2c6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .14em;
          text-align: right;
        }

        #dn-terms .terms-hero {
          padding: 75px 0 42px;
        }

        #dn-terms .terms-label {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #67cfc0;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-terms .terms-label::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-terms .terms-hero h1 {
          margin: 0;
          color: #f0fbfa;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: clamp(36px, 7vw, 64px);
          line-height: 1.16;
          letter-spacing: -.05em;
          overflow-wrap: anywhere;
        }

        #dn-terms .terms-hero h1 span {
          color: #38dff5;
        }

        #dn-terms .terms-hero p {
          max-width: 650px;
          margin: 18px 0 0;
          color: #91aab1;
          font-size: 14px;
          line-height: 1.95;
        }

        #dn-terms .terms-content {
          display: grid;
          gap: 14px;
        }

        #dn-terms .terms-section {
          min-width: 0;
          padding: 25px 27px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 14px;
          background: linear-gradient(130deg,#0c292d,#0b2029);
        }

        #dn-terms .terms-section h2 {
          margin: 0 0 13px;
          color: #72d9ca;
          font-family: "Space Grotesk", Arial, sans-serif;
          font-size: 18px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        #dn-terms .terms-section p,
        #dn-terms .terms-section li {
          color: #a0b5ba;
          font-size: 13px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-terms .terms-section p {
          margin: 0;
        }

        #dn-terms .terms-section ul {
          margin: 10px 0 0;
          padding-left: 21px;
        }

        #dn-terms .terms-section li {
          margin: 6px 0;
          padding-left: 3px;
        }

        #dn-terms .terms-contact-link {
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

        #dn-terms .terms-note {
          margin-top: 18px;
          padding: 19px 21px;
          border: 1px solid rgba(255,190,100,.23);
          border-radius: 12px;
          background: rgba(255,190,100,.045);
          color: #c5bba7;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-terms .terms-footer {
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

        #dn-terms .terms-footer strong {
          color: #d8f5f4;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-terms .terms-footer span {
          color: #79949c;
          font-size: 11px;
        }

        #dn-terms .terms-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 600px) {
          #dn-terms {
            padding: 0 19px;
          }

          #dn-terms .terms-topbar {
            min-height: 66px;
          }

          #dn-terms .terms-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
          }

          #dn-terms .terms-hero {
            padding: 54px 0 31px;
          }

          #dn-terms .terms-hero p {
            font-size: 13px;
          }

          #dn-terms .terms-section {
            padding: 20px;
            border-radius: 12px;
          }

          #dn-terms .terms-section h2 {
            font-size: 16px;
          }

          #dn-terms .terms-section p,
          #dn-terms .terms-section li {
            font-size: 12px;
            line-height: 1.9;
          }

          #dn-terms .terms-note {
            padding: 16px;
            font-size: 11px;
          }

          #dn-terms .terms-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="terms-container">
        <nav className="terms-topbar" aria-label="Page navigation">
          <Link className="terms-back" href="/">
            Back to Home
          </Link>
          <span className="terms-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="terms-hero">
          <div className="terms-label">LEGAL / TERMS</div>
          <h1>
            Terms &amp; <span>Conditions.</span>
          </h1>
          <p>
            These terms describe the general conditions for
            accessing and using DIMENSION NEXUS websites,
            products and digital services.
          </p>
        </header>

        <div className="terms-content">
          {sections.map((section) => (
            <section className="terms-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>

        <aside className="terms-note">
          This is an initial terms draft, not a substitute for
          legal review. It must be checked against the actual
          services, applicable laws and business arrangements
          before publication.
        </aside>

        <footer className="terms-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
