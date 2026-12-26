
export default function ProductDetailsLoading() {
  return (
    <main className="product-loading" aria-label="Loading product details">
      <header className="loading-header">
        <span className="loading-back skeleton" />
        <span className="loading-brand skeleton" />
      </header>

      <section className="loading-content">
        <div className="loading-title skeleton" />
        <div className="loading-image skeleton" />
        <div className="loading-description skeleton" />
        <div className="loading-description short skeleton" />
        <div className="loading-action skeleton" />
      </section>

      <style>{`
        .product-loading {
          box-sizing: border-box;
          min-height: 100vh;
          min-height: 100dvh;
          padding: 0 14px 24px;
          color: var(--text, #fff);
          background:
            radial-gradient(
              ellipse at 88% 5%,
              var(--aurora-one, rgba(0, 190, 255, .12)),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 55%,
              var(--aurora-two, rgba(0, 210, 160, .08)),
              transparent 38%
            ),
            var(--bg, #07111f);
        }

        .loading-header {
          display: flex;
          align-items: center;
          gap: 14px;
          height: 68px;
        }

        .skeleton {
          background: linear-gradient(
            100deg,
            var(--panel, #142337) 20%,
            rgba(120, 190, 220, .16) 38%,
            var(--panel, #142337) 56%
          );
          background-size: 200% 100%;
          animation: skeleton-shimmer 1.7s ease-in-out infinite;
          border: 1px solid var(--line, rgba(255,255,255,.08));
        }

        .loading-back,
        .loading-brand,
        .loading-title,
        .loading-image,
        .loading-description,
        .loading-action {
          border-radius: 10px;
        }

        .loading-back {
          width: 38px;
          height: 38px;
          border-radius: 50%;
        }

        .loading-brand {
          width: 145px;
          height: 16px;
          border: 0;
          border-radius: 6px;
        }

        .loading-content {
          display: flex;
          flex-direction: column;
          gap: 14px;
          width: 100%;
          max-width: 850px;
          margin: 0 auto;
        }

        .loading-title {
          width: 55%;
          height: 25px;
          margin: 8px auto;
          border: 0;
        }

        .loading-image {
          width: 100%;
          aspect-ratio: 3 / 4;
          max-height: 65vh;
          border-radius: 13px;
        }

        .loading-description {
          width: 90%;
          height: 12px;
          border: 0;
          border-radius: 6px;
        }

        .loading-description.short {
          width: 58%;
        }

        .loading-action {
          width: 100%;
          height: 48px;
          margin-top: 8px;
          border-radius: 10px;
        }

        @keyframes skeleton-shimmer {
          0% {
            background-position: 100% 0;
          }

          100% {
            background-position: -100% 0;
          }
        }

        @media (min-width: 700px) {
          .loading-image {
            max-height: 650px;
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
