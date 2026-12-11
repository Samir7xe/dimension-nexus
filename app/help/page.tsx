
import Link from "next/link";

const helpTopics = [
  {
    number: "01",
    title: "Exploring Products",
    description:
      "Visit the Products page to explore published applications, digital tools and services. Select a product to view its details and availability.",
  },
  {
    number: "02",
    title: "Using a Product",
    description:
      "Open a product from its details page. Follow the instructions and information provided by that product to get started.",
  },
  {
    number: "03",
    title: "Downloads and Availability",
    description:
      "Product availability depends on its release status. Available download links and official destinations are displayed on the relevant product pages.",
  },
  {
    number: "04",
    title: "Latest Announcements",
    description:
      "Visit the What's New page to read official announcements, product news and important platform updates.",
  },
  {
    number: "05",
    title: "Website Navigation",
    description:
      "Use the website navigation to access Products, Downloads, What's New, About and other available sections.",
  },
];

export default function HelpPage() {
  return (
    <main id="dn-help">
      <style>{`
        #dn-help {
          min-height: 100vh;
          padding: 0 22px;
          color: #f0fbfa;
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            #04131b;
          font-family: "DM Sans", sans-serif;
        }

        #dn-help * {
          box-sizing: border-box;
        }

        #dn-help .help-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        #dn-help .help-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-help .help-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-help .help-back:hover {
          color: #38dff5;
        }

        #dn-help .help-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-help .help-hero {
          max-width: 740px;
          padding: 72px 0 42px;
        }

        #dn-help .help-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-help .help-eyebrow::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-help .help-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 64px);
          line-height: 1.16;
          letter-spacing: -.05em;
          overflow-wrap: anywhere;
        }

        #dn-help .help-hero h1 span {
          color: #38dff5;
        }

        #dn-help .help-hero p {
          max-width: 590px;
          margin: 19px 0 0;
          color: #9bb4b9;
          font-size: 14px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        #dn-help .help-section-heading {
          margin: 0 0 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        #dn-help .help-section-heading h2 {
          margin: 0;
          color: #e5fafa;
          font-family: "Space Grotesk", sans-serif;
          font-size: 18px;
          line-height: 1.4;
        }

        #dn-help .help-section-heading span {
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .1em;
        }

        #dn-help .help-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        #dn-help .help-card {
          min-width: 0;
          min-height: 175px;
          padding: 23px;
          display: flex;
          align-items: flex-start;
          gap: 17px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 15px;
          background: linear-gradient(135deg, rgba(12,43,55,.94), rgba(6,25,35,.96));
          transition: border-color .2s ease, transform .2s ease;
        }

        #dn-help .help-card:hover {
          border-color: rgba(56,223,245,.4);
          transform: translateY(-3px);
        }

        #dn-help .help-number {
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 10px;
          background: rgba(56,223,245,.08);
          color: #38dff5;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          font-weight: 800;
        }

        #dn-help .help-card-content {
          min-width: 0;
        }

        #dn-help .help-card h3 {
          margin: 2px 0 10px;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 17px;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        #dn-help .help-card p {
          margin: 0;
          color: #9bb4b9;
          font-size: 12px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        #dn-help .help-contact {
          margin-top: 30px;
          padding: 28px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 22px;
          border: 1px solid rgba(56,223,245,.22);
          border-radius: 16px;
          background:
            radial-gradient(ellipse at 90% 10%, rgba(56,223,245,.1), transparent 55%),
            #09232e;
        }

        #dn-help .help-contact-copy {
          min-width: 0;
        }

        #dn-help .help-contact h2 {
          margin: 0;
          color: #f0ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 22px;
          line-height: 1.4;
        }

        #dn-help .help-contact h2 span {
          color: #38dff5;
        }

        #dn-help .help-contact p {
          max-width: 520px;
          margin: 10px 0 0;
          color: #9bb4b9;
          font-size: 12px;
          line-height: 1.9;
        }

        #dn-help .help-contact-link {
          min-height: 45px;
          flex: 0 0 auto;
          padding: 0 19px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 0;
          border-radius: 8px;
          background: linear-gradient(110deg, #38dff5, #16b9b0);
          color: #03202a;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
          transition: filter .2s ease, transform .2s ease;
        }

        #dn-help .help-contact-link:hover {
          filter: brightness(1.1);
          transform: translateY(-2px);
        }

        #dn-help .help-footer {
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

        #dn-help .help-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-help .help-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-help .help-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 700px) {
          #dn-help {
            padding: 0 19px;
          }

          #dn-help .help-topbar {
            min-height: 66px;
          }

          #dn-help .help-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-help .help-hero {
            padding: 53px 0 32px;
          }

          #dn-help .help-hero p {
            margin-top: 14px;
            font-size: 13px;
          }

          #dn-help .help-list {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          #dn-help .help-card {
            min-height: auto;
            padding: 20px;
            gap: 14px;
          }

          #dn-help .help-card h3 {
            font-size: 16px;
          }

          #dn-help .help-card p {
            font-size: 12px;
          }

          #dn-help .help-contact {
            align-items: flex-start;
            flex-direction: column;
            padding: 23px;
            gap: 17px;
          }

          #dn-help .help-contact h2 {
            font-size: 20px;
          }

          #dn-help .help-contact-link {
            width: 100%;
          }

          #dn-help .help-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="help-container">
        <nav className="help-topbar" aria-label="Page navigation">
          <Link className="help-back" href="/">
            Back to Home
          </Link>
          <span className="help-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="help-hero">
          <div className="help-eyebrow">SUPPORT / HELP CENTER</div>

          <h1>
            How Can We
            <br />
            <span>Help You?</span>
          </h1>

          <p>
            Find useful information about DIMENSION NEXUS,
            explore available products and learn how to
            navigate the platform.
          </p>
        </header>

        <section aria-label="Help topics">
          <div className="help-section-heading">
            <h2>Help &amp; Guides</h2>
            <span>05 TOPICS</span>
          </div>

          <div className="help-list">
            {helpTopics.map(topic => (
              <article className="help-card" key={topic.number}>
                <span className="help-number">{topic.number}</span>

                <div className="help-card-content">
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="help-contact">
          <div className="help-contact-copy">
            <h2>
              Need More <span>Assistance?</span>
            </h2>
            <p>
              If you need further assistance, visit our Contact
              page to find the available support options.
            </p>
          </div>

          <Link className="help-contact-link" href="/contact">
            Visit Contact Page
          </Link>
        </section>

        <footer className="help-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
