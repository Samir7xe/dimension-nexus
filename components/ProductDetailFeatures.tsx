
"use client";

import ProductEngagement from "@/components/ProductEngagement";
import ProductUpdates from "@/components/ProductUpdates";
import RecentlyViewed, {
  type RecentProduct,
} from "@/components/RecentlyViewed";

type ProductDetailFeaturesProps = {
  slug: string;
  productName: string;
  productType: string;
  currentProduct: Omit<RecentProduct, "viewedAt">;
};

export default function ProductDetailFeatures({
  slug,
  productName,
  productType,
  currentProduct,
}: ProductDetailFeaturesProps) {
  return (
    <section
      className="product-detail-features-compact"
      aria-label="Product community and additional features"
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

        <RecentlyViewed
          currentProduct={currentProduct}
          title="Recently Viewed Products"
          limit={6}
        />
      </div>

      <style jsx>{`
        .product-detail-features-compact {
          box-sizing: border-box;
          width: min(100%, 350px);
          aspect-ratio: 1 / 1;
          height: auto;
          margin: 0 auto;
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
          min-height: 34px;
          flex: 0 0 34px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 11px;
          border-bottom: 1px solid var(--line);
          color: var(--muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .compact-feature-icon {
          color: var(--cyan);
          font-size: 16px;
        }

        .compact-features-content {
          box-sizing: border-box;
          min-width: 0;
          min-height: 0;
          flex: 1;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: var(--cyan) transparent;
          padding: 0 9px 9px;
        }

        .compact-features-content::-webkit-scrollbar {
          width: 4px;
        }

        .compact-features-content::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: var(--cyan);
        }

        .compact-features-content :global(.product-updates-section),
        .compact-features-content :global(.engagement-section),
        .compact-features-content :global(.recent-section) {
          box-sizing: border-box;
          width: 100%;
          max-width: 100%;
          margin: 0;
          padding: 9px 0;
          border: 0;
          border-radius: 0;
          box-shadow: none;
          background: transparent;
        }

        .compact-features-content :global(.updates-heading),
        .compact-features-content :global(.engagement-heading) {
          margin-bottom: 8px;
        }

        .compact-features-content :global(.updates-heading h2),
        .compact-features-content :global(.engagement-heading h2) {
          margin: 3px 0;
          font-size: 14px;
        }

        .compact-features-content :global(.updates-heading p),
        .compact-features-content :global(.engagement-heading p),
        .compact-features-content :global(.updates-card p),
        .compact-features-content :global(.subscription-card small) {
          font-size: 10px;
          line-height: 1.4;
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
        .compact-features-content :global(.version-item),
        .compact-features-content :global(.review-card),
        .compact-features-content :global(.engagement-form) {
          padding: 9px;
          border-radius: 9px;
        }

        .compact-features-content :global(.updates-card h3),
        .compact-features-content :global(.version-item h3),
        .compact-features-content :global(.latest-version-card h3) {
          margin: 4px 0;
          font-size: 12px;
        }

        .compact-features-content :global(.updates-button),
        .compact-features-content :global(.engagement-button) {
          min-height: 34px;
          padding: 6px 9px;
          border-radius: 7px;
          font-size: 11px;
        }

        .compact-features-content :global(.updates-email-label) {
          gap: 4px;
          margin: 6px 0;
          font-size: 10px;
        }

        .compact-features-content :global(.updates-email-label input),
        .compact-features-content :global(.engagement-form input),
        .compact-features-content :global(.engagement-form textarea),
        .compact-features-content :global(.engagement-form select) {
          min-height: 33px;
          padding: 7px;
          border-radius: 6px;
          font-size: 11px;
        }

        .compact-features-content :global(.engagement-summary) {
          gap: 9px;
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
          margin: 8px 0;
        }

        .compact-features-content :global(.engagement-actions > *) {
          min-width: 0;
        }

        .compact-features-content :global(.review-area),
        .compact-features-content :global(.reviews-list),
        .compact-features-content :global(.version-history) {
          margin-top: 12px;
        }

        .compact-features-content :global(.review-area h3),
        .compact-features-content :global(.reviews-list h3),
        .compact-features-content :global(.engagement-form h3),
        .compact-features-content :global(.version-heading h2) {
          margin-bottom: 5px;
          font-size: 13px;
        }

        .compact-features-content :global(.review-area > p),
        .compact-features-content :global(.engagement-form > p),
        .compact-features-content :global(.review-card p),
        .compact-features-content :global(.version-item p),
        .compact-features-content :global(.latest-version-card p) {
          font-size: 10px;
          line-height: 1.4;
        }

        .compact-features-content :global(.engagement-form) {
          gap: 6px;
          margin-top: 8px;
        }

        .compact-features-content :global(.engagement-form label) {
          margin-top: 3px;
          font-size: 10px;
        }

        .compact-features-content :global(.rating-picker) {
          gap: 5px;
        }

        .compact-features-content :global(.rating-picker button) {
          font-size: 22px;
        }

        .compact-features-content :global(.review-card h4) {
          margin: 5px 0 3px;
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

        .compact-features-content :global(.recent-section) {
          padding: 9px 0;
          border-top: 1px solid var(--line);
        }

        .compact-features-content :global(.recent-heading) {
          margin-bottom: 7px;
        }

        .compact-features-content :global(.recent-heading h2) {
          font-size: 12px;
        }

        .compact-features-content :global(.recent-item) {
          min-height: 36px;
          padding: 5px 7px;
        }

        @media (max-width: 380px) {
          .compact-features-heading {
            min-height: 30px;
            flex-basis: 30px;
          }

          .compact-features-content {
            padding-right: 7px;
            padding-left: 7px;
          }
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
