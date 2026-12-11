
import Link from "next/link";

const helpTopics = [
  {
    number: "01",
    title: "Exploring Products",
    description:
      "Visit the Products page to explore published applications, digital tools and services. Select any product to view its details and availability.",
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
    <main className="help-page">
      <style>{`
        .help-page {
          min-height: 100vh;
          padding: 30px 7% 25px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 80% 10%, #103b3c 0%, transparent 35%),
            #06131b;
          font-family: Arial, sans-serif;
        }
        .help-page a {
          color: inherit;
          text-decoration: none;
        }
        .help-back {
          color: #72d9ca !important;
          font-size: 14px;
        }
        .help-hero {
          max-width: 850px;
          margin: 100px auto 60px;
        }
        .help-eyebrow {
          color: #67cfc0;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .22em;
        }
        .help-hero h1 {
          font-size: clamp(43px, 8vw, 76px);
          letter-spacing: -.06em;
          margin: 20px 0;
        }
        .help-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .help-hero p {
          max-width: 580px;
          color: #91aab1;
          line-height: 1.9;
          font-size: 15px;
        }
        .help-list {
          max-width: 850px;
          margin: auto;
        }
        .help-card {
          display: flex;
          gap: 22px;
          padding: 25px;
          margin-bottom: 16px;
          border: 1px solid #1d3b43;
          border-radius: 17px;
          background: #0b2029;
        }
        .help-number {
          color: #61d1c4;
          font-size: 13px;
          letter-spacing: .12em;
          padding-top: 4px;
        }
        .help-card h2 {
          font-size: 19px;
          margin: 0 0 10px;
        }
        .help-card p {
          color: #91aab1;
          font-size: 13px;
          line-height: 1.85;
          margin: 0;
        }
        .help-contact {
          max-width: 850px;
          margin: 45px auto 0;
          padding: 28px;
          border: 1px solid #24534f;
          border-radius: 17px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .help-contact h2 {
          font-size: 22px;
          margin: 0 0 10px;
        }
        .help-contact h2 span {
          color: #65d1c3;
        }
        .help-contact p {
          color: #91aab1;
          line-height: 1.8;
          font-size: 13px;
        }
        .help-contact a {
          display: inline-block;
          margin-top: 10px;
          padding: 12px 18px;
          border-radius: 9px;
          color: #06131b;
          background: linear-gradient(100deg,#55d7d0,#66d99d);
          font-size: 13px;
          font-weight: 700;
        }
        .help-footer {
          max-width: 850px;
          margin: 75px auto 0;
          padding-top: 22px;
          border-top: 1px solid #1d3b43;
          color: #79949c;
          font-size: 12px;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .help-footer strong {
          color: #68d4c7;
        }
        @media(max-width:600px) {
          .help-page { padding: 25px 5% 20px; }
          .help-hero { margin: 75px auto 45px; }
          .help-card { padding: 20px; gap: 15px; }
          .help-contact { padding: 22px; }
        }
      `}</style>

      <Link className="help-back" href="/">
        Back to Home
      </Link>

      <header className="help-hero">
        <span className="help-eyebrow">
          SUPPORT / HELP CENTER
        </span>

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

      <section className="help-list">
        {helpTopics.map(topic => (
          <article className="help-card" key={topic.number}>
            <span className="help-number">{topic.number}</span>

            <div>
              <h2>{topic.title}</h2>
              <p>{topic.description}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="help-contact">
        <h2>
          Need More <span>Assistance?</span>
        </h2>

        <p>
          If you need further assistance, visit our Contact
          page to find the available support options.
        </p>

        <Link href="/contact">
          Visit Contact Page
        </Link>
      </section>

      <footer className="help-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <Link href="/">Home</Link>
      </footer>
    </main>
  );
}
