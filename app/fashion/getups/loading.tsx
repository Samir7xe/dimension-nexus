export default function FashionGetupsLoading() {
  return (
    <main className="getups-loading">
      <header className="loading-header">
        <span className="loading-back skeleton" />
        <span className="loading-brand skeleton" />
      </header>

      <section className="loading-content">
        <div className="loading-heading">
          <span className="loading-eyebrow skeleton" />
          <span className="loading-title skeleton" />
          <span className="loading-subtitle skeleton" />
        </div>

        <div className="loading-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <div className="loading-card" key={index}>
              <div className="loading-image skeleton" />
            </div>
          ))}
        </div>
      </section>

      <style>{`
        .getups-loading {
          min-height: 100vh;
          min-height: 100dvh;
          color: var(--text, #fff);
          background:
            radial-gradient(
              ellipse at 88% 8%,
              var(--aurora-one, rgba(0,190,255,.12)),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 55%,
              var(--aurora-two, rgba(0,210,160,.08)),
              transparent 36%
            ),
            var(--bg, #07111f);
        }

        .loading-header {
          position: sticky;
          top: 0;
          z-index: 10;
          display: flex;
          align-items: center;
          gap: 14px;
          height: 65px;
          padding: 0 16px;
          background: var(--bg, #07111f);
          border-bottom: 1px solid var(--line, rgba(255,255,255,.08));
        }

        .skeleton {
          background: linear-gradient(
            100deg,
            var(--panel, #142337) 20%,
            rgba(120,190,220,.18) 38%,
            var(--panel, #142337) 56%
          );
          background-size: 200% 100%;
          animation: getups-shimmer 1.4s ease-in-out infinite;
        }

        .loading-back {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border-radius: 50%;
        }

        .loading-brand {
          width: 145px;
          height: 15px;
          border-radius: 5px;
        }

        .loading-content {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 18px 22px 60px;
        }

        .loading-heading {
          display: flex;
          flex-direction: column;
          gap: 9px;
          margin-bottom: 22px;
        }

        .loading-eyebrow {
          width: 145px;
          height: 10px;
          border-radius: 4px;
        }

        .loading-title {
          width: 180px;
          height: 31px;
          border-radius: 6px;
        }

        .loading-subtitle {
          width: 230px;
          max-width: 80%;
          height: 12px;
          border-radius: 5px;
        }

        .loading-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .loading-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line, rgba(255,255,255,.08));
          border-radius: 11px;
          background: var(--surface-card, #101c2d);
        }

        .loading-image {
          width: 100%;
          aspect-ratio: 3 / 4;
        }

        @keyframes getups-shimmer {
          0% {
            background-position: 100% 0;
          }
          100% {
            background-position: -100% 0;
          }
        }

        @media (max-width: 600px) {
          .loading-content {
            padding: 13px 12px 50px;
          }

          .loading-grid {
            gap: 8px;
          }

          .loading-card {
            border-radius: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .skeleton {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
