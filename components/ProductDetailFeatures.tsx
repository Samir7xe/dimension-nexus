
"use client";

import { useState } from "react";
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

type FeatureTab = "updates" | "community" | "recent";

export default function ProductDetailFeatures({
  slug,
  productName,
  productType,
  currentProduct,
}: ProductDetailFeaturesProps) {
  const [activeTab, setActiveTab] = useState<FeatureTab>("updates");

  return (
    <section
      className="product-detail-features-compact"
      aria-label="Product features"
    >
      <nav className="compact-feature-nav" aria-label="Product features">
        <button
          type="button"
          className={activeTab === "updates" ? "active" : ""}
          onClick={() => setActiveTab("updates")}
          aria-label="Product updates and follow"
          aria-pressed={activeTab === "updates"}
          title="Updates"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 7v5h-5M4 17v-5h5" />
            <path d="M5.6 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.4-3" />
          </svg>
        </button>

        <button
          type="button"
          className={activeTab === "community" ? "active" : ""}
          onClick={() => setActiveTab("community")}
          aria-label="Reviews, rating and community"
          aria-pressed={activeTab === "community"}
          title="Reviews and community"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
          </svg>
        </button>

        <button
          type="button"
          className={activeTab === "recent" ? "active" : ""}
          onClick={() => setActiveTab("recent")}
          aria-label="Recently viewed products"
          aria-pressed={activeTab === "recent"}
          title="Recently viewed"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3.5 2" />
          </svg>
        </button>
      </nav>

      <div className="compact-features-content" key={activeTab}>
        {activeTab === "updates" && (
          <ProductUpdates
            slug={slug}
            productType={productType}
          />
        )}

        {activeTab === "community" && (
          <ProductEngagement
            slug={slug}
            productName={productName}
          />
        )}

        {activeTab === "recent" && (
          <RecentlyViewed
            currentProduct={currentProduct}
            title="Recently Viewed Products"
            limit={6}
          />
        )}
      </div>

      <style jsx>{`
        .product-detail-features-compact {
          box-sizing: border-box;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          aspect-ratio: 1 / 1;
          height: auto;
          margin: 0 auto;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          border: 1px solid var(--line);
          border-radius: 14px;
          color: var(--text);
          background: var(--panel);
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12);
        }

        .compact-feature-nav {
          box-sizing: border-box;
          flex: 0 0 52px;
          min-height: 52px;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          border-bottom: 1px solid var(--line);
          background: var(--panel);
        }

        .compact-feature-nav button {
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 0;
          border-right: 1px solid var(--line);
          color: var(--muted);
          background: transparent;
          cursor: pointer;
          transition: color 0.2s ease, background 0.2s ease;
        }

        .compact-feature-nav button:last-child {
          border-right: 0;
        }

        .compact-feature-nav button svg {
          width: 21px;
          height: 21px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .compact-feature-nav button:hover,
        .compact-feature-nav button.active {
          color: var(--cyan);
          background: var(--bg-soft);
        }

        .compact-feature-nav button.active {
          box-shadow: inset 0 -2px 0 var(--cyan);
        }

        .compact-feature-nav button:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: -3px;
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
        .compact-features-content :global(.engagement-section),
        .compact-features-content :global(.recent-section) {
          box-sizing: border-box;
          width: 100%;
          max-width: 100%;
          margin: 0;
          padding: 10px 0;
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
          box-sizing: border-box;
          max-width: 100%;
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
          box-sizing: border-box;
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
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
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
          max-width: 100%;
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
          padding: 10px 0;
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
          .compact-feature-nav {
            flex-basis: 46px;
            min-height: 46px;
          }

          .compact-feature-nav button svg {
            width: 19px;
            height: 19px;
          }

          .compact-features-content {
            padding-right: 7px;
            padding-left: 7px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .compact-feature-nav button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
