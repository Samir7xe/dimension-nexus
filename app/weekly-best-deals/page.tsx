
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

type DealProduct = {
  id: string;
  name: string;
  slug: string;
  sellingPrice: string | null;
  originalPrice: string | null;
  currency: string;
  logo: {
    id: string;
    fileUrl: string;
  } | null;
  mediaItems: {
    id: string;
    displayOrder: number;
    media: {
      id: string;
      fileUrl: string;
      altText: string | null;
    };
  }[];
  offerEndsAt: string;
};

type DealCategory = {
  id: string;
  name: string;
  products: DealProduct[];
};

type DealsResponse = {
  success: boolean;
  categories: DealCategory[];
  productCount: number;
};

function formatPrice(
  value: string | null,
  currency: string
): string | null {
  if (value === null) return null;

  const amount = Number(value);

  if (!Number.isFinite(amount)) return null;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

function getDiscount(
  selling: string | null,
  original: string | null
): number | null {
  if (selling === null || original === null) return null;

  const current = Number(selling);
  const previous = Number(original);

  if (
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous <= current ||
    previous <= 0
  ) {
    return null;
  }

  return Math.round(((previous - current) / previous) * 100);
}

function getProductImage(product: DealProduct) {
  if (product.logo?.fileUrl) {
    return {
      fileUrl: product.logo.fileUrl,
      altText: product.name,
    };
  }

  const firstImage = [...product.mediaItems]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .find((item) => item.media?.fileUrl);

  if (!firstImage) return null;

  return {
    fileUrl: firstImage.media.fileUrl,
    altText: firstImage.media.altText || product.name,
  };
}

function ProductCard({ product }: { product: DealProduct }) {
  const image = getProductImage(product);
  const sellingPrice = formatPrice(
    product.sellingPrice,
    product.currency
  );
  const originalPrice = formatPrice(
    product.originalPrice,
    product.currency
  );
  const discount = getDiscount(
    product.sellingPrice,
    product.originalPrice
  );

  return (
    <Link
      href={`/products/${encodeURIComponent(product.slug)}`}
      className="weekly-deal-card"
      aria-label={product.name}
    >
      <div className="weekly-deal-image-wrap">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.fileUrl}
            alt={image.altText}
            className="weekly-deal-image"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="weekly-deal-image-placeholder">
            ✦
          </div>
        )}

        <span className="weekly-deal-star" aria-label="Weekly Best Deal">
          ★
        </span>

        {discount !== null && (
          <span className="weekly-deal-discount">
            {discount}% OFF
          </span>
        )}

        {(sellingPrice || originalPrice) && (
          <span className="weekly-deal-pricing">
            {sellingPrice && (
              <span className="weekly-deal-selling">
                {sellingPrice}
              </span>
            )}

            {originalPrice && discount !== null && (
              <span className="weekly-deal-original">
                {originalPrice}
              </span>
            )}
          </span>
        )}
      </div>

      <div className="weekly-deal-card-info">
        <h2>{product.name}</h2>
      </div>
    </Link>
  );
}

function ProductSkeleton() {
  return (
    <div className="weekly-skeleton-card" aria-hidden="true">
      <div className="weekly-skeleton-image" />
      <div className="weekly-skeleton-line" />
    </div>
  );
}

export default function WeeklyBestDealsPage() {
  const [categories, setCategories] = useState<DealCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDeals() {
      try {
        setLoading(true);
        setError(false);

        const response = await fetch("/api/weekly-best-deals", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load weekly deals.");
        }

        const data: DealsResponse = await response.json();

        if (!data.success || !Array.isArray(data.categories)) {
          throw new Error("Invalid weekly deals response.");
        }

        setCategories(
          data.categories.filter(
            (category) => category.products.length > 0
          )
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadDeals();

    return () => controller.abort();
  }, []);

  const productCount = categories.reduce(
    (total, category) => total + category.products.length,
    0
  );

  return (
    <main className="weekly-deals-page">
      <div className="weekly-deals-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <div className="weekly-deals-main">
        <header className="weekly-deals-hero">
          <span className="weekly-deals-eyebrow">
            DIMENSION NEXUS / SPECIAL OFFERS
          </span>

          <div className="weekly-deals-title-row">
            <span className="weekly-deals-title-star">★</span>
            <h1>Weekly Best Deals</h1>
          </div>

          <p>
            Discover this week's selected fashion offers.
          </p>

          {!loading && !error && productCount > 0 && (
            <span className="weekly-deals-count">
              {productCount} SPECIAL OFFERS
            </span>
          )}
        </header>

        {loading ? (
          <div className="weekly-loading">
            {Array.from({ length: 2 }).map((_, index) => (
              <section className="weekly-loading-section" key={index}>
                <div className="weekly-skeleton-heading" />
                <div className="weekly-skeleton-row">
                  {Array.from({ length: 3 }).map((__, cardIndex) => (
                    <ProductSkeleton key={cardIndex} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : error ? (
          <div className="weekly-deals-state" role="alert">
            <span>✦</span>
            <h2>Unable to load Weekly Best Deals</h2>
            <p>Please check your connection and try again.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="weekly-deals-state">
            <span>★</span>
            <h2>No Weekly Deals Available</h2>
            <p>
              New selected offers will appear here when available.
            </p>
            <Link href="/products">Explore Products →</Link>
          </div>
        ) : (
          <div className="weekly-category-list">
            {categories.map((category) => (
              <section
                className="weekly-category-section"
                key={category.id}
              >
                <div className="weekly-category-heading">
                  <h2>{category.name}</h2>
                  <span className="weekly-category-line" />
                </div>

                <div
                  className="weekly-category-scroll"
                  aria-label={`${category.name} products`}
                >
                  <div className="weekly-category-track">
                    {category.products.map((product) => (
                      <div
                        className="weekly-category-item"
                        key={product.id}
                      >
                        <ProductCard product={product} />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <footer className="weekly-deals-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>INNOVATING BEYOND DIMENSIONS ✦</span>
      </footer>

      <style>{`
        .weekly-deals-page {
          min-height: 100vh;
          min-height: 100dvh;
          color: var(--text);
          background:
            radial-gradient(ellipse at 88% 8%, var(--aurora-one), transparent 34%),
            radial-gradient(ellipse at 8% 55%, var(--aurora-two), transparent 36%),
            var(--bg);
        }

        .weekly-deals-page * {
          box-sizing: border-box;
        }

        .weekly-deals-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .weekly-deals-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 20px 22px 65px;
        }

        .weekly-deals-hero {
          padding: 20px 0 25px;
          margin-bottom: 24px;
          border-bottom: 1px solid var(--line);
        }

        .weekly-deals-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .weekly-deals-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 12px;
        }

        .weekly-deals-title-star {
          color: #e5ad43;
          font-size: 30px;
          filter: drop-shadow(0 0 10px rgba(229,173,67,.45));
        }

        .weekly-deals-title-row h1 {
          margin: 0;
          font-size: clamp(23px, 5vw, 34px);
          font-weight: 900;
          line-height: 1.25;
        }

        .weekly-deals-hero p {
          margin: 10px 0 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .weekly-deals-count {
          display: inline-block;
          margin-top: 13px;
          padding: 6px 9px;
          border: 1px solid rgba(229,173,67,.35);
          border-radius: 6px;
          background: rgba(229,173,67,.09);
          color: #e5ad43;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .1em;
        }

        .weekly-category-section {
          min-width: 0;
          margin-bottom: 32px;
        }

        .weekly-category-heading {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 14px;
        }

        .weekly-category-heading h2 {
          flex-shrink: 0;
          margin: 0;
          color: var(--text);
          font-size: clamp(15px, 2.5vw, 19px);
          font-weight: 850;
        }

        .weekly-category-line {
          width: 100%;
          height: 1px;
          background: linear-gradient(
            90deg,
            rgba(229,173,67,.65),
            var(--line),
            transparent
          );
        }

        .weekly-category-scroll {
          width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          scrollbar-width: thin;
          scrollbar-color: rgba(229,173,67,.5) transparent;
          overscroll-behavior-x: contain;
          scroll-snap-type: x mandatory;
          -webkit-overflow-scrolling: touch;
        }

        .weekly-category-track {
          display: flex;
          align-items: stretch;
          gap: 16px;
          width: 100%;
        }

        .weekly-category-item {
          flex: 0 0 calc((100% - 32px) / 3);
          min-width: 0;
          scroll-snap-align: start;
        }

        .weekly-deal-card {
          display: block;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
          color: inherit;
          text-decoration: none;
          transition: border-color .2s ease, transform .2s ease;
        }

        .weekly-deal-card:hover {
          border-color: rgba(229,173,67,.65);
          transform: translateY(-2px);
        }

        .weekly-deal-image-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .weekly-deal-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .weekly-deal-card:hover .weekly-deal-image {
          transform: scale(1.035);
        }

        .weekly-deal-image-placeholder {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          background: var(--surface);
          color: var(--cyan);
          font-size: 34px;
        }

        .weekly-deal-star {
          position: absolute;
          top: 8px;
          right: 8px;
          z-index: 2;
          display: grid;
          width: 27px;
          height: 27px;
          place-items: center;
          border: 1px solid rgba(255,220,145,.65);
          border-radius: 50%;
          background: rgba(20,15,5,.78);
          color: #ffd36c;
          font-size: 15px;
          filter: drop-shadow(0 0 7px rgba(229,173,67,.35));
        }

        .weekly-deal-discount {
          position: absolute;
          top: 8px;
          left: 8px;
          padding: 5px 7px;
          border: 1px solid rgba(76,227,160,.35);
          border-radius: 6px;
          background: rgba(4,19,27,.82);
          color: #86f5b8;
          font-size: 8px;
          font-weight: 900;
        }

        .weekly-deal-pricing {
          position: absolute;
          bottom: 7px;
          left: 7px;
          z-index: 2;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 5px;
          width: fit-content;
          max-width: calc(100% - 14px);
          padding: 3px 5px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 4px;
          background: rgba(0,0,0,.68);
          color: #fff;
          line-height: 1.25;
          backdrop-filter: blur(5px);
        }

        .weekly-deal-selling {
          color: #70f0e1;
          font-size: 9px;
          font-weight: 850;
          white-space: nowrap;
        }

        .weekly-deal-original {
          color: rgba(255,255,255,.68);
          font-size: 7px;
          text-decoration: line-through;
          white-space: nowrap;
        }

        .weekly-deal-card-info {
          padding: 10px 10px 12px;
        }

        .weekly-deal-card-info h2 {
          display: -webkit-box;
          min-height: 20px;
          margin: 0;
          overflow: hidden;
          color: var(--text);
          font-size: 12px;
          font-weight: 850;
          line-height: 1.5;
          overflow-wrap: anywhere;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .weekly-deals-state {
          padding: 48px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--surface);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .weekly-deals-state > span {
          color: #e5ad43;
          font-size: 35px;
        }

        .weekly-deals-state h2 {
          color: var(--text);
          font-size: 18px;
        }

        .weekly-deals-state a,
        .weekly-deals-state button {
          display: inline-block;
          margin-top: 12px;
          padding: 10px 17px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: transparent;
          color: var(--cyan);
          text-decoration: none;
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .weekly-loading {
          display: grid;
          gap: 30px;
        }

        .weekly-skeleton-heading {
          width: 35%;
          height: 17px;
          margin-bottom: 14px;
          border-radius: 5px;
          background: rgba(125,165,180,.16);
        }

        .weekly-skeleton-row {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 16px;
        }

        .weekly-skeleton-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
        }

        .weekly-skeleton-image {
          aspect-ratio: 3 / 4;
          background: linear-gradient(
            110deg,
            rgba(125,165,180,.1),
            rgba(125,165,180,.2),
            rgba(125,165,180,.1)
          );
          background-size: 200% 100%;
          animation: weeklyShimmer 1.5s linear infinite;
        }

        .weekly-skeleton-line {
          height: 10px;
          margin: 12px;
          border-radius: 5px;
          background: rgba(125,165,180,.16);
        }

        @keyframes weeklyShimmer {
          to { background-position: -200% 0; }
        }

        .weekly-deals-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .weekly-deals-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media(max-width:700px) {
          .weekly-deals-main {
            padding: 12px 13px 55px;
          }

          .weekly-category-track {
            gap: 8px;
          }

          .weekly-category-item {
            flex-basis: calc((100% - 16px) / 3);
          }

          .weekly-deal-card,
          .weekly-skeleton-card {
            border-radius: 8px;
          }

          .weekly-deal-card-info {
            padding: 8px 7px 10px;
          }

          .weekly-deal-card-info h2 {
            font-size: 10px;
          }

          .weekly-deal-discount {
            top: 5px;
            left: 5px;
            padding: 4px 5px;
            font-size: 7px;
          }

          .weekly-deal-star {
            top: 5px;
            right: 5px;
            width: 23px;
            height: 23px;
            font-size: 13px;
          }

          .weekly-deal-pricing {
            bottom: 5px;
            left: 5px;
            gap: 4px;
            padding: 3px 4px;
          }

          .weekly-deal-selling {
            font-size: 8px;
          }

          .weekly-deal-original {
            font-size: 6px;
          }

          .weekly-skeleton-row {
            gap: 8px;
          }

          .weekly-deals-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media(max-width:350px) {
          .weekly-category-track {
            gap: 5px;
          }

          .weekly-category-item {
            flex-basis: calc((100% - 10px) / 3);
          }

          .weekly-deal-card-info h2 {
            font-size: 9px;
          }

          .weekly-deal-selling {
            font-size: 7px;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .weekly-deals-page *,
          .weekly-deals-page *::before,
          .weekly-deals-page *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
