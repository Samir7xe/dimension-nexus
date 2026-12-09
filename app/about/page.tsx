export default function AboutPage() {
  return (
    <main className="about-page">
      <style>{`
        .about-page {
          min-height: 100vh;
          padding: 30px 7% 25px;
          color: #eaf8f7;
          background:
            radial-gradient(ellipse at 80% 10%, #103b3c 0%, transparent 35%),
            #06131b;
          font-family: Arial, sans-serif;
        }
        .about-page a {
          color: inherit;
          text-decoration: none;
        }
        .about-back {
          color: #72d9ca !important;
          font-size: 14px;
        }
        .about-hero {
          max-width: 900px;
          margin: 100px auto 75px;
        }
        .about-eyebrow {
          color: #67cfc0;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .22em;
        }
        .about-hero h1 {
          font-size: clamp(43px, 8vw, 78px);
          letter-spacing: -.065em;
          line-height: 1.05;
          margin: 20px 0;
        }
        .about-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .about-hero p {
          max-width: 620px;
          color: #9bb1b7;
          line-height: 1.9;
          font-size: 16px;
        }
        .about-section {
          max-width: 900px;
          margin: 0 auto 55px;
        }
        .about-section h2 {
          font-size: 27px;
          margin-bottom: 17px;
        }
        .about-section h2 span {
          color: #65d1c3;
        }
        .about-section p {
          color: #91aab1;
          line-height: 1.9;
          font-size: 14px;
        }
        .about-values {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-top: 25px;
        }
        .about-value {
          padding: 24px;
          border: 1px solid #1d3b43;
          border-radius: 17px;
          background: #0b2029;
        }
        .about-value small {
          color: #62d0c3;
          letter-spacing: .13em;
          font-size: 10px;
        }
        .about-value h3 {
          font-size: 18px;
          margin: 16px 0 10px;
        }
        .about-value p {
          font-size: 13px;
          line-height: 1.8;
          margin: 0;
        }
        .about-footer {
          max-width: 900px;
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
        .about-footer strong {
          color: #68d4c7;
        }
        @media(max-width:650px) {
          .about-page { padding: 25px 5% 20px; }
          .about-hero { margin: 75px auto 55px; }
          .about-values { grid-template-columns: 1fr; }
          .about-value { padding: 21px; }
        }
      `}</style>

      <a className="about-back" href="/">← Back to Home</a>

      <header className="about-hero">
        <span className="about-eyebrow">ABOUT / DIMENSION NEXUS</span>
        <h1>
          Technology with
          <br />
          a <span>New Perspective.</span>
        </h1>
        <p>
          DIMENSION NEXUS is a growing digital technology initiative
          focused on exploring ideas, building useful products and
          creating modern digital experiences.
        </p>
      </header>

      <section className="about-section">
        <h2>Who <span>We Are.</span></h2>
        <p>
          DIMENSION NEXUS brings together digital products,
          application concepts and technology projects under one
          identity. Our journey is focused on learning, innovation
          and turning ideas into practical digital experiences.
        </p>
      </section>

      <section className="about-section">
        <h2>Our <span>Direction.</span></h2>
        <p>
          We aim to explore modern technologies and develop products
          that are useful, accessible and thoughtfully designed.
          Every project is an opportunity to experiment, improve
          and build something meaningful.
        </p>
      </section>

      <section className="about-section">
        <h2>What We <span>Value.</span></h2>

        <div className="about-values">
          <article className="about-value">
            <small>01 / INNOVATION</small>
            <h3>Think Beyond</h3>
            <p>
              Exploring fresh ideas and new possibilities through
              technology.
            </p>
          </article>

          <article className="about-value">
            <small>02 / EXPERIENCE</small>
            <h3>Built with Purpose</h3>
            <p>
              Creating digital experiences with usability,
              clarity and thoughtful design.
            </p>
          </article>

          <article className="about-value">
            <small>03 / PROGRESS</small>
            <h3>Always Evolving</h3>
            <p>
              Learning, improving and developing better ideas
              with every project.
            </p>
          </article>
        </div>
      </section>

      <footer className="about-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
