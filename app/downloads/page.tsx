const downloads = [
  {
    name: "Real Friend Finder",
    type: "Web Application",
    version: "Web version",
    status: "Available on Web",
    href: "https://real-friend-finder-samir.onrender.com",
    action: "Open Web App"
  },
  {
    name: "DIMENSION NEXUS App",
    type: "Android Application",
    version: "Coming soon",
    status: "In Development",
    href: "",
    action: "Coming Soon"
  }
];

export default function DownloadsPage() {
  return (
    <main className="downloads-page">
      <style>{`
        .downloads-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .downloads-page a { color: inherit; text-decoration: none; }
        .downloads-back { color: #72d9ca !important; font-size: 14px; }
        .downloads-hero { max-width: 950px; margin: 85px auto 45px; }
        .downloads-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .downloads-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .downloads-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .downloads-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .downloads-list { max-width: 950px; margin: auto; display: grid; gap: 18px; }
        .download-card {
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 20px; padding: 26px;
          border: 1px solid #20464a; border-radius: 18px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .download-info { display: flex; align-items: center; gap: 18px; }
        .download-icon {
          width: 58px; height: 58px; display: grid; place-items: center;
          border: 1px solid #28615d; border-radius: 16px;
          color: #72d9ca; font-size: 25px; background: #102f32;
        }
        .download-info h2 { margin: 0 0 8px; font-size: 19px; }
        .download-info p { margin: 0; color: #91aab1; font-size: 13px; line-height: 1.8; }
        .download-status { color: #72d9ca; font-size: 12px; margin-top: 7px; }
        .download-action {
          display: inline-block; padding: 12px 18px; border-radius: 10px;
          border: 1px solid #398f85; color: #8ce5d6 !important;
          font-size: 13px; font-weight: 700;
        }
        .download-action.disabled { opacity: .5; border-color: #456067; }
        .downloads-note {
          max-width: 950px; margin: 24px auto 0; padding: 18px;
          border: 1px solid #31534d; border-radius: 12px;
          color: #a0b5ba; background: #081a22;
          font-size: 13px; line-height: 1.8;
        }
        .downloads-footer {
          max-width: 950px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .downloads-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .downloads-page { padding: 25px 5% 20px; }
          .downloads-hero { margin: 65px auto 35px; }
          .download-card { padding: 20px; }
          .download-action { width: 100%; text-align: center; }
        }
      `}</style>

      <a className="downloads-back" href="/">← Back to Home</a>

      <header className="downloads-hero">
        <span className="downloads-label">APPS / DOWNLOADS</span>
        <h1>Get Your <span>Apps.</span></h1>
        <p>
          Explore DIMENSION NEXUS applications.
          Open available web products and check
          back for upcoming downloads.
        </p>
      </header>

      <div className="downloads-list">
        {downloads.map((item) => (
          <article className="download-card" key={item.name}>
            <div className="download-info">
              <div className="download-icon">✦</div>
              <div>
                <h2>{item.name}</h2>
                <p>{item.type} · {item.version}</p>
                <div className="download-status">{item.status}</div>
              </div>
            </div>

            {item.href ? (
              <a
                className="download-action"
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {item.action} ↗
              </a>
            ) : (
              <span className="download-action disabled">
                {item.action}
              </span>
            )}
          </article>
        ))}
      </div>

      <div className="downloads-note">
        Download availability and version information
        will be updated as products are released.
        Only use official DIMENSION NEXUS download links.
      </div>

      <footer className="downloads-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <a href="/">Home ↗</a>
      </footer>
    </main>
  );
}
