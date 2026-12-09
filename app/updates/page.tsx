const updates = [
  {
    version: "01",
    title: "DIMENSION NEXUS Website",
    date: "December 2026",
    description:
      "The official DIMENSION NEXUS website experience is taking shape with a new identity, product showcase and responsive design.",
    status: "BUILDING",
  },
  {
    version: "02",
    title: "Dimensions AI",
    date: "Coming Soon",
    description:
      "An AI platform concept focused on bringing intelligent digital experiences and useful tools together.",
    status: "IN DEVELOPMENT",
  },
  {
    version: "03",
    title: "More Digital Products",
    date: "Planned",
    description:
      "New applications, services and technology projects will be introduced here as they become available.",
    status: "PLANNED",
  },
];

export default function UpdatesPage() {
  return (
    <main className="updates-page">
      <style>{`
        .updates-page {
          min-height: 100vh;
          padding: 35px 7% 25px;
          color: #eaf8f7;
          background: #06131b;
          font-family: Arial, sans-serif;
        }
        .updates-page a { color: inherit; text-decoration: none; }
        .updates-back { color: #72d9ca !important; font-size: 14px; }
        .updates-heading { max-width: 760px; margin: 90px auto 55px; }
        .updates-eyebrow {
          color: #67cfc0; font-size: 11px;
          letter-spacing: .22em; font-weight: 700;
        }
        .updates-heading h1 {
          font-size: clamp(42px, 8vw, 76px);
          letter-spacing: -.06em; margin: 18px 0;
        }
        .updates-heading h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent; background-clip: text;
        }
        .updates-heading p {
          color: #91aab1; line-height: 1.8; max-width: 540px;
        }
        .updates-list { max-width: 850px; margin: auto; }
        .update-card {
          position: relative; padding: 28px;
          margin-bottom: 18px; border: 1px solid #1d3b43;
          border-radius: 18px; background: #0b2029;
        }
        .update-top {
          display: flex; justify-content: space-between;
          gap: 15px; align-items: center; flex-wrap: wrap;
        }
        .update-number { color: #5ed1c5; font-size: 12px; letter-spacing: .15em; }
        .update-status {
          color: #80d9b3; border: 1px solid #285c52;
          border-radius: 30px; padding: 7px 11px;
          font-size: 9px; letter-spacing: .1em;
        }
        .update-card h2 { font-size: 23px; margin: 24px 0 10px; }
        .update-date { color: #65c7bd; font-size: 12px; }
        .update-card p { color: #91aab1; line-height: 1.8; font-size: 14px; }
        .updates-footer {
          max-width: 850px; margin: 70px auto 0;
          padding-top: 22px; border-top: 1px solid #1d3b43;
          color: #79949c; font-size: 12px;
          display: flex; justify-content: space-between; gap: 12px;
          flex-wrap: wrap;
        }
        .updates-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .updates-page { padding: 25px 5% 20px; }
          .updates-heading { margin: 75px auto 40px; }
          .update-card { padding: 21px; }
        }
      `}</style>

      <a className="updates-back" href="/">← Back to Home</a>

      <header className="updates-heading">
        <span className="updates-eyebrow">DIMENSION NEXUS / WHAT'S NEW</span>
        <h1>Latest <span>Updates.</span></h1>
        <p>
          Follow our journey. Explore product announcements,
          development progress and upcoming releases.
        </p>
      </header>

      <section className="updates-list">
        {updates.map((item) => (
          <article className="update-card" key={item.version}>
            <div className="update-top">
              <span className="update-number">UPDATE / {item.version}</span>
              <span className="update-status">{item.status}</span>
            </div>

            <h2>{item.title}</h2>
            <span className="update-date">{item.date}</span>
            <p>{item.description}</p>
          </article>
        ))}
      </section>

      <footer className="updates-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
