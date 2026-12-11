
import Link from "next/link";

const values = [
  {
    number: "01",
    label: "INNOVATION",
    title: "Think Beyond",
    description:
      "Exploring fresh ideas and new possibilities through technology.",
  },
  {
    number: "02",
    label: "EXPERIENCE",
    title: "Built with Purpose",
    description:
      "Creating digital experiences with usability, clarity and thoughtful design.",
  },
  {
    number: "03",
    label: "PROGRESS",
    title: "Always Evolving",
    description:
      "Learning, improving and developing better ideas with every project.",
  },
];

export default function AboutPage() {
  return (
    <main id="dn-about">
      <style>{`
        #dn-about {
          min-height: 100vh;
          padding: 0 22px;
          color: #f0fbfa;
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            #04131b;
          font-family: "DM Sans", sans-serif;
        }

        #dn-about * {
          box-sizing: border-box;
        }

        #dn-about .about-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        #dn-about .about-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-about .about-back {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-about .about-back:hover {
          color: #38dff5;
        }

        #dn-about .about-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-about .about-hero {
          max-width: 790px;
          padding: 86px 0 75px;
        }

        #dn-about .about-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 21px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-about .about-eyebrow::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-about .about-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(40px, 7.5vw, 70px);
          line-height: 1.16;
          letter-spacing: -.055em;
          overflow-wrap: anywhere;
        }

        #dn-about .about-hero h1 span {
          color: #38dff5;
        }

        #dn-about .about-hero p {
          max-width: 620px;
          margin: 22px 0 0;
          color: #9bb4b9;
          font-size: 14px;
          line-height: 1.95;
          overflow-wrap: anywhere;
        }

        #dn-about .about-section {
          margin: 0 0 48px;
          padding: 30px;
          border: 1px solid rgba(169,220,220,.14);
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(12,43,55,.88), rgba(6,25,35,.92));
        }

        #dn-about .about-section-label {
          display: inline-block;
          margin-bottom: 14px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .16em;
        }

        #dn-about .about-section h2 {
          margin: 0;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 27px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        #dn-about .about-section h2 span {
          color: #38dff5;
        }

        #dn-about .about-section > p {
          max-width: 760px;
          margin: 15px 0 0;
          color: #9bb4b9;
          font-size: 13px;
          line-height: 2;
          overflow-wrap: anywhere;
        }

        #dn-about .about-values-section {
          margin-bottom: 60px;
        }

        #dn-about .about-values-heading {
          margin-bottom: 20px;
        }

        #dn-about .about-values-heading small {
          display: block;
          margin-bottom: 11px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .16em;
        }

        #dn-about .about-values-heading h2 {
          margin: 0;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 30px;
          line-height: 1.35;
        }

        #dn-about .about-values-heading h2 span {
          color: #38dff5;
        }

        #dn-about .about-values {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        #dn-about .about-value {
          min-width: 0;
          min-height: 205px;
          padding: 24px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 15px;
          background: #09232e;
          transition: border-color .2s ease, transform .2s ease;
        }

        #dn-about .about-value:hover {
          border-color: rgba(56,223,245,.4);
          transform: translateY(-3px);
        }

        #dn-about .about-value-number {
          width: 38px;
          height: 38px;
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

        #dn-about .about-value small {
          display: block;
          margin-top: 19px;
          color: #79d7d1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .14em;
        }

        #dn-about .about-value h3 {
          margin: 9px 0 0;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 17px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        #dn-about .about-value p {
          margin: 10px 0 0;
          color: #9bb4b9;
          font-size: 12px;
          line-height: 1.85;
          overflow-wrap: anywhere;
        }

        #dn-about .about-footer {
          min-height: 95px;
          padding: 22px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          border-top: 1px solid rgba(169,220,220,.15);
        }

        #dn-about .about-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-about .about-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-about .about-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 700px) {
          #dn-about {
            padding: 0 19px;
          }

          #dn-about .about-topbar {
            min-height: 66px;
          }

          #dn-about .about-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-about .about-hero {
            padding: 58px 0 42px;
          }

          #dn-about .about-hero p {
            margin-top: 16px;
            font-size: 13px;
          }

          #dn-about .about-section {
            margin-bottom: 20px;
            padding: 22px;
          }

          #dn-about .about-section h2 {
            font-size: 23px;
          }

          #dn-about .about-section > p {
            font-size: 12px;
          }

          #dn-about .about-values-section {
            margin-top: 42px;
            margin-bottom: 42px;
          }

          #dn-about .about-values-heading h2 {
            font-size: 25px;
          }

          #dn-about .about-values {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          #dn-about .about-value {
            min-height: auto;
            padding: 21px;
          }

          #dn-about .about-value h3 {
            font-size: 16px;
          }

          #dn-about .about-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="about-container">
        <nav className="about-topbar" aria-label="Page navigation">
          <Link className="about-back" href="/">
            Back to Home
          </Link>
          <span className="about-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="about-hero">
          <div className="about-eyebrow">
            ABOUT / DIMENSION NEXUS
          </div>

          <h1>
            Technology with
            <br />
            a <span>New Perspective.</span>
          </h1>

          <p>
            DIMENSION NEXUS is a growing digital technology
            initiative focused on exploring ideas, building
            useful products and creating modern digital
            experiences.
          </p>
        </header>

        <section className="about-section">
          <span className="about-section-label">
            OUR IDENTITY / 01
          </span>
          <h2>
            Who <span>We Are.</span>
          </h2>
          <p>
            DIMENSION NEXUS brings together digital products,
            application concepts and technology projects under
            one identity. Our journey is focused on learning,
            innovation and turning ideas into practical digital
            experiences.
          </p>
        </section>

        <section className="about-section">
          <span className="about-section-label">
            OUR MISSION / 02
          </span>
          <h2>
            Our <span>Direction.</span>
          </h2>
          <p>
            We aim to explore modern technologies and develop
            products that are useful, accessible and thoughtfully
            designed. Every project is an opportunity to
            experiment, improve and build something meaningful.
          </p>
        </section>

        <section className="about-values-section">
          <div className="about-values-heading">
            <small>OUR PRINCIPLES / 03</small>
            <h2>
              What We <span>Value.</span>
            </h2>
          </div>

          <div className="about-values">
            {values.map(value => (
              <article className="about-value" key={value.number}>
                <div className="about-value-number">
                  {value.number}
                </div>
                <small>{value.label}</small>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="about-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
