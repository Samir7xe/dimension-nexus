import SiteHeader from "@/components/SiteHeader";

export default function FashionGetupLoading() {
  return (
    <main className="getup-loading-page">
      <div className="getup-loading-header">
        <SiteHeader
          variant="back"
          backHref="/fashion/getups"
        />
      </div>

      <section className="getup-loading-main">
        <div className="getup-loading-heading">
          <div className="skeleton skeleton-eyebrow" />
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-description" />
        </div>

        <div className="getup-loading-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="loading-product-card" key={index}>
              <div className="skeleton skeleton-image" />
              <div className="skeleton skeleton-name" />
              <div className="skeleton skeleton-price" />
              <div className="skeleton skeleton-button" />
            </div>
          ))}
        </div>
      </section>

      <style>{`
        .getup-loading-page {
          min-height: 100vh;
          min-height: 100dvh;
          background: var(--bg);
          color: var(--text);
        }

        .getup-loading-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .getup-loading-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 18px 22px 65px;
        }

        .getup-loading-heading {
          margin-bottom: 20px;
        }

        .skeleton {
          position: relative;
          overflow: hidden;
          border-radius: 7px;
          background: var(--surface-card);
        }

        .skeleton::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, .09),
            transparent
          );
          animation: getupShimmer 1.35s infinite;
        }

        .skeleton-eyebrow {
          width: 155px;
          height: 10px;
          margin-bottom: 12px;
        }

        .skeleton-title {
          width: 190px;
          height: 31px;
          margin-bottom: 9px;
        }

        .skeleton-description {
          width: 235px;
          max-width: 80%;
          height: 12px;
        }

        .getup-loading-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .loading-product-card {
          min-width: 0;
          overflow: hidden;
          padding-bottom: 12px;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
        }

        .skeleton-image {
          width: 100%;
          aspect-ratio: 3 / 4;
          border-radius: 0;
        }

        .skeleton-name {
          width: 72%;
          height: 13px;
          margin: 13px 11px 10px;
        }

        .skeleton-price {
          width: 38%;
          height: 12px;
          margin: 0 11px 12px;
        }

        .skeleton-button {
          width: calc(100% - 22px);
          height: 36px;
          margin: 0 11px;
        }

        @keyframes getupShimmer {
          100% {
            transform: translateX(100%);
          }
        }

        @media (max-width: 600px) {
          .getup-loading-main {
            padding: 13px 12px 50px;
          }

          .getup-loading-grid {
            gap: 8px;
          }

          .loading-product-card {
            border-radius: 8px;
          }

          .skeleton-name {
            margin-left: 8px;
          }

          .skeleton-price {
            margin-left: 8px;
          }

          .skeleton-button {
            width: calc(100% - 16px);
            margin-left: 8px;
          }
        }
      `}</style>
    </main>
  );
}
