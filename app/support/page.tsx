
export default function SupportPage() {
  const supportItems = [
    {
      number: "01",
      title: "Product Help",
      description:
        "Need help using one of our applications? Visit the Help Center for available guidance and product information.",
      link: "/help",
      label: "Visit Help Center",
    },
    {
      number: "02",
      title: "Report a Problem",
      description:
        "Found a broken page, unexpected behavior, or another issue? Contact us with a clear description of the problem.",
      link: "/contact",
      label: "Contact Us",
    },
    {
      number: "03",
      title: "Product Updates",
      description:
        "Stay informed about announcements, improvements, and development updates across our products.",
      link: "/updates",
      label: "View Updates",
    },
    {
      number: "04",
      title: "Security Concerns",
      description:
        "Review our security information if you notice a possible security issue or have a security-related concern.",
      link: "/security",
      label: "Security Information",
    },
    {
      number: "05",
      title: "Privacy and Legal",
      description:
        "Read our policies to understand the general terms and privacy information for using this website.",
      link: "/privacy",
      label: "Privacy Policy",
    },
  ];

  return (
    <main className="support-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .support-page {
          min-height: 100vh;
          width: 100%;
          overflow-x: hidden;
          padding: 24px 20px 28px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 80% 0%, rgba(16, 77, 78, .38), transparent 38%),
            #06131b;
          font-family: Arial, Helvetica, sans-serif;
        }

        .support-page a {
          text-decoration: none;
        }

        .support-container {
          width: 100%;
          max-width: 980px;
          margin: 0 auto;
        }

        .support-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }

        .support-back {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 10px 15px;
          border: 1px solid #24464d;
          border-radius: 10px;
          color: #9ce9df;
          background: #0b2029;
          font-size: 13px;
          font-weight: 700;
        }

        .support-brand {
          color: #78dacf;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .12em;
          overflow-wrap: anywhere;
        }

        .support-hero {
          padding: clamp(48px, 9vw, 88px) 0 42px;
          max-width: 760px;
        }

        .support-label {
          display: inline-block;
          color: #69d8cb;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .2em;
          line-height: 1.6;
        }

        .support-hero h1 {
          margin: 17px 0;
          max-width: 100%;
          color: #f0fbfa;
          font-size: clamp(36px, 8vw, 68px);
          line-height: 1.12;
          letter-spacing: -.045em;
          overflow-wrap: anywhere;
        }

        .support-hero h1 span {
          color: #65d9ce;
        }

        .support-hero p {
          max-width: 620px;
          margin: 0;
          color: #a1b7bd;
          font-size: 15px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        .support-section-heading {
          margin: 0 0 18px;
          color: #e9f8f6;
          font-size: 19px;
          line-height: 1.4;
        }

        .support-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .support-card {
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 24px;
          border: 1px solid #20464a;
          border-radius: 17px;
          background: linear-gradient(145deg, #0d292e, #0a1e27);
        }

        .support-number {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 34px;
          margin-bottom: 17px;
          border: 1px solid #28635f;
          border-radius: 9px;
          color: #7ce1d4;
          background: rgba(37, 123, 115, .14);
          font-size: 11px;
          font-weight: 800;
        }

        .support-card h2 {
          width: 100%;
          margin: 0 0 10px;
          color: #78ded2;
          font-size: 19px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        .support-card p {
          width: 100%;
          margin: 0 0 22px;
          color: #a5bbc0;
          font-size: 14px;
          line-height: 1.85;
          overflow-wrap: anywhere;
          flex: 1;
        }

        .support-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          max-width: 100%;
          min-height: 44px;
          padding: 11px 16px;
          border: 1px solid #398f85;
          border-radius: 10px;
          color: #a0eee2;
          background: rgba(34, 119, 109, .13);
          font-size: 13px;
          font-weight: 700;
          line-height: 1.5;
          text-align: center;
          overflow-wrap: anywhere;
          transition: background .2s ease, border-color .2s ease;
        }

        .support-link:hover {
          background: rgba(34, 119, 109, .28);
          border-color: #65d9ce;
        }

        .support-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 58px;
          padding-top: 22px;
          border-top: 1px solid #1d3b43;
          color: #829ba2;
          font-size: 12px;
          line-height: 1.7;
        }

        .support-footer strong {
          color: #72d9ce;
          letter-spacing: .1em;
        }

        .support-footer a {
          color: #a0e8df;
          font-weight: 700;
        }

        @media (max-width: 640px) {
          .support-page {
            padding: 18px 15px 22px;
          }

          .support-hero {
            padding: 55px 0 32px;
          }

          .support-hero p {
            font-size: 14px;
          }

          .support-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 13px;
          }

          .support-card {
            padding: 20px;
          }

          .support-card h2 {
            font-size: 18px;
          }

          .support-card p {
            font-size: 14px;
            margin-bottom: 18px;
          }

          .support-footer {
            margin-top: 42px;
          }
        }

        @media (max-width: 360px) {
          .support-page {
            padding-right: 12px;
            padding-left: 12px;
          }

          .support-card {
            padding: 17px;
          }

          .support-hero h1 {
            font-size: 35px;
          }
        }
      `}</style>

      <div className="support-container">
        <nav className="support-topbar">
          <a className="support-back" href="/">
            Back to Home
          </a>
          <span className="support-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="support-hero">
          <span className="support-label">HELP / SUPPORT</span>
          <h1>
            We're Here to <span>Help.</span>
          </h1>
          <p>
            Find help with DIMENSION NEXUS products, report an issue,
            or explore our support resources. Choose the section
            that matches what you need.
          </p>
        </header>

        <section aria-labelledby="support-resources-heading">
          <h2
            className="support-section-heading"
            id="support-resources-heading"
          >
            Support Resources
          </h2>

          <div className="support-grid">
            {supportItems.map((item) => (
              <article className="support-card" key={item.number}>
                <span className="support-number">{item.number}</span>
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                <a className="support-link" href={item.link}>
                  {item.label}
                </a>
              </article>
            ))}
          </div>
        </section>

        <footer className="support-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <a href="/">Home</a>
        </footer>
      </div>
    </main>
  );
}
