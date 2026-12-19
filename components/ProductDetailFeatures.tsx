
"use client";

import ProductEngagement from "@/components/ProductEngagement";
import ProductUpdates from "@/components/ProductUpdates";

type ProductDetailFeaturesProps = {
  slug: string;
  productName: string;
  productType: string;
};

export default function ProductDetailFeatures({
  slug,
  productName,
  productType,
}: ProductDetailFeaturesProps) {
  return (
    <section
      className="product-detail-features-compact"
      aria-label="Product updates and community features"
    >
      <div className="compact-features-heading">
        <span className="compact-feature-icon" aria-hidden="true">
          ✦
        </span>
        <span>PRODUCT COMMUNITY</span>
      </div>

      <div className="compact-features-content">
        <ProductUpdates
          slug={slug}
          productType={productType}
        />

        <ProductEngagement
          slug={slug}
          productName={productName}
        />
      </div>

      <style jsx>{`
        .product-detail-features-compact {
          width: 100%;
          max-width: 350px;
          height: 350px;
          max-height: 350px;
          margin: 18px auto 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          border: 1px solid var(--line);
          border-radius: 15px;
          color: var(--text);
          background: var(--panel);
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
        }

        .compact-features-heading {
          min-height: 38px;
          flex: 0 0 38px;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 0 12px;
          border-bottom: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .compact-feature-icon {
          color: var(--cyan);
          font-size: 17px;
        }

        .compact-features-content {
          min-height: 0;
          flex: 1;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: var(--cyan) transparent;
          padding: 0 10px 10px;
        }

        .compact-features-content::-webkit-scrollbar {
          width: 4px;
        }

        .compact-features-content::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: var(--cyan);
        }

        .compact-features-content :global(.product-updates-section),
        .compact-features-content :global(.engagement-section) {
          width: 100%;
          max-width: 100%;
          margin: 0;
          padding: 10px 0;
        }

        .compact-features-content :global(.updates-heading),
        .compact-features-content :global(.engagement-heading) {
          margin-bottom: 9px;
        }

        .compact-features-content :global(.updates-heading h2),
        .compact-features-content :global(.engagement-heading h2) {
          margin: 3px 0;
          font-size: 15px;
        }

        .compact-features-content :global(.updates-heading p),
        .compact-features-content :global(.engagement-heading p) {
          display: none;
        }

        .compact-features-content :global(.updates-eyebrow),
        .compact-features-content :global(.engagement-eyebrow) {
          font-size: 9px;
          letter-spacing: 1px;
        }

        .compact-features-content :global(.updates-action-grid) {
          gap: 7px;
        }

        .compact-features-content :global(.updates-card),
        .compact-features-content :global(.latest-version-card),
        .compact-features-content :global(.version-item) {
          padding: 10px;
          border-radius: 9px;
        }

        .compact-features-content :global(.updates-card h3),
        .compact-features-content :global(.version-item h3),
        .compact-features-content :global(.latest-version-card h3) {
          margin: 4px 0;
          font-size: 13px;
        }

        .compact-features-content :global(.updates-card p),
        .compact-features-content :global(.version-item p),
        .compact-features-content :global(.latest-version-card p) {
          font-size: 11px;
          line-height: 1.4;
        }

        .compact-features-content :global(.updates-card-icon) {
          font-size: 19px;
        }

        .compact-features-content :global(.updates-email-label) {
          gap: 4px;
          margin: 6px 0;
          font-size: 11px;
        }

        .compact-features-content :global(.updates-email-label input) {
          min-height: 35px;
          padding: 7px;
          font-size: 12px;
        }

        .compact-features-content :global(.updates-button),
        .compact-features-content :global(.engagement-button) {
          min-height: 34px;
          padding: 6px 10px;
          border-radius: 7px;
          font-size: 11px;
        }

        .compact-features-content :global(.subscription-card small) {
          font-size: 9px;
          line-height: 1.4;
        }

        .compact-features-content :global(.version-history) {
          margin-top: 12px;
        }

        .compact-features-content :global(.version-heading) {
          gap: 6px;
          margin-bottom: 8px;
        }

        .compact-features-content :global(.version-heading h2) {
          font-size: 14px;
        }

        .compact-features-content :global(.version-count) {
          font-size: 10px;
        }

        .compact-features-content :global(.version-list) {
          gap: 7px;
        }

        .compact-features-content :global(.engagement-summary) {
          gap: 10px;
          padding: 9px;
          border-radius: 9px;
        }

        .compact-features-content :global(.rating-number strong) {
          font-size: 25px;
        }

        .compact-features-content :global(.engagement-summary p) {
          margin-top: 2px;
          font-size: 10px;
        }

        .compact-features-content :global(.rating-stars) {
          font-size: 13px;
        }

        .compact-features-content :global(.engagement-actions) {
          gap: 6px;
          margin: 9px 0;
        }

        .compact-features-content :global(.review-area),
        .compact-features-content :global(.reviews-list) {
          margin-top: 13px;
        }

        .compact-features-content :global(.review-area h3),
        .compact-features-content :global(.reviews-list h3),
        .compact-features-content :global(.engagement-form h3) {
          margin-bottom: 5px;
          font-size: 14px;
        }

        .compact-features-content :global(.review-area > p),
        .compact-features-content :global(.engagement-form > p) {
          font-size: 10px;
          line-height: 1.4;
        }

        .compact-features-content :global(.engagement-form) {
          gap: 6px;
          margin-top: 8px;
          padding: 10px;
          border-radius: 9px;
        }

        .compact-features-content :global(.engagement-form label) {
          margin-top: 3px;
          font-size: 10px;
        }

        .compact-features-content :global(.engagement-form input),
        .compact-features-content :global(.engagement-form textarea),
        .compact-features-content :global(.engagement-form select) {
          min-height: 33px;
          padding: 7px;
          border-radius: 6px;
          font-size: 11px;
        }

        .compact-features-content :global(.engagement-form textarea) {
          min-height: 55px;
        }

        .compact-features-content :global(.rating-picker) {
          gap: 5px;
        }

        .compact-features-content :global(.rating-picker button) {
          font-size: 22px;
        }

        .compact-features-content :global(.review-card) {
          padding: 10px;
          border-radius: 8px;
        }

        .compact-features-content :global(.review-card p) {
          font-size: 11px;
          line-height: 1.4;
        }

        .compact-features-content :global(.review-card h4) {
          margin: 6px 0 3px;
          font-size: 12px;
        }

        .compact-features-content :global(.review-card time) {
          font-size: 9px;
        }

        .compact-features-content :global(.engagement-success),
        .compact-features-content :global(.engagement-error),
        .compact-features-content :global(.updates-message),
        .compact-features-content :global(.updates-error) {
          margin-top: 7px;
          padding: 7px;
          font-size: 10px;
        }

        @media (prefers-reduced-motion: reduce) {
          .compact-features-content {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </section>
  );
}
