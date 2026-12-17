
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  type: string;
  shopUrl: string | null;
  image: string | null;
  imageAlt: string;
  sellingPrice?: number | string | null;
  originalPrice?: number | string | null;
  currency?: string;
  gallery: {
    fileUrl: string;
    altText: string | null;
  }[];
  displayOrder: number;
};

type FashionCollection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  products: FashionProduct[];
};

function trackFashionShopClick(slug: string) {
  void fetch(
    `/api/fashion/products/${encodeURIComponent(slug)}/go`,
    {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
    }
  ).catch(() => {
    // Analytics must not block the affiliate destination.
  });
}

function formatPrice(
  value: number | string | null | undefined,
  currency = "INR"
) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) return null;

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function FashionCarousel({
  collection,
}: {
  collection: FashionCollection;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const products = collection.products;

  const updateActiveIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(".fashion-product-card")
    );

    if (!cards.length) return;

    const trackCenter =
      track.scrollLeft + track.clientWidth / 2;

    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
      const center = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(center - trackCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActiveIndex(closestIndex);
  }, []);

  function scrollToProduct(index: number) {
    const track = trackRef.current;
    if (!track) return;

    const card = track.querySelectorAll<HTMLElement>(
      ".fashion-product-card"
    )[index];

    card?.scrollIntoView({
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "auto"
        : "smooth",
      block: "nearest",
      inline: "center",
    });
  }

  if (!products.length) return null;

  return (
    <section className="fashion-collection">
      <div className="fashion-collection-heading">
        <h2>{collection.name}</h2>

        <Link
          href={`/fashion/collections/${encodeURIComponent(
            collection.slug
          )}`}
          className="fashion-category-arrow"
          aria-label={`View all ${collection.name} products`}
        >
          →
        </Link>
      </div>

      <div
        className="fashion-carousel-track"
        ref={trackRef}
        onScroll={updateActiveIndex}
      >
        {products.map((product) => {
          const sellingPrice = formatPrice(
            product.sellingPrice,
            product.currency
          );

          const originalPrice = formatPrice(
            product.originalPrice,
            product.currency
          );

          const productHref = `/products/${encodeURIComponent(
            product.slug
          )}`;

          return (
            <article
              className="fashion-product-card"
              key={product.id}
            >
              <Link
                href={productHref}
                className="fashion-product-image"
                aria-label={`View ${product.name}`}
              >
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.image}
                    alt={product.imageAlt || product.name}
                    loading="lazy"
                  />
                ) : (
                  <span className="fashion-image-placeholder">
                    ✦
                  </span>
                )}
              </Link>

              {product.shopUrl ? (
                <a
                  href={product.shopUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="fashion-shop-overlay"
                  onClick={() =>
                    trackFashionShopClick(product.slug)
                  }
                >
                  Go to Shop <span>↗</span>
                </a>
              ) : (
                <span
                  className="fashion-shop-overlay disabled"
                  aria-disabled="true"
                >
                  Shop link unavailable
                </span>
              )}

              <div className="fashion-product-info">
                <Link
                  href={productHref}
                  className="fashion-product-name"
                >
                  {product.name}
                </Link>

                <div className="fashion-price-row">
                  {sellingPrice ? (
                    <span className="fashion-selling-price">
                      {sellingPrice}
                    </span>
                  ) : (
                    <span className="fashion-price-unavailable">
                      Price unavailable
                    </span>
                  )}

                  {originalPrice && (
                    <span className="fashion-original-price">
                      {originalPrice}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {products.length > 1 && (
        <div className="fashion-carousel-dots">
          {products.map((product, index) => (
            <button
              type="button"
              key={product.id}
              className={
                activeIndex === index ? "active" : ""
              }
              onClick={() => scrollToProduct(index)}
              aria-label={`Show product ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function FashionPage() {
  const [collections, setCollections] = useState<
    FashionCollection[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const response = await fetch("/api/fashion/collections", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Fashion collections could not be loaded.");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.collections)) {
        throw new Error("Invalid collections response.");
      }

      setCollections(
        data.collections.filter(
          (collection: FashionCollection) =>
            Array.isArray(collection.products) &&
            collection.products.length > 0
        )
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  return (
    <main className="fashion-page">
      <div className="fashion-sticky-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="fashion-main">
        <header className="fashion-page-heading">
          <span className="fashion-eyebrow">
            DISCOVER YOUR STYLE
          </span>

          <h1>Fashion Collections</h1>
        </header>

        {loading ? (
          <div className="fashion-state" role="status">
            <span className="fashion-loader" />
            Loading collections...
          </div>
        ) : error ? (
          <div className="fashion-state" role="alert">
            <h2>Unable to load collections</h2>
            <p>Please check your connection and try again.</p>

            <button
              type="button"
              onClick={() => void loadCollections()}
            >
              Try Again
            </button>
          </div>
        ) : collections.length === 0 ? (
          <div className="fashion-empty">
            <span>✦</span>
            <h2>Something New Is Coming</h2>
            <p>
              Fashion collections will appear here when
              published by Dimension Nexus.
            </p>
          </div>
        ) : (
          collections.map((collection) => (
            <FashionCarousel
              key={collection.id}
              collection={collection}
            />
          ))
        )}
      </section>

      <footer className="fashion-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .fashion-page {
          min-height: 100vh;
          color: var(--text);
          background: var(--bg);
        }

        .fashion-sticky-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .fashion-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 32px 22px 75px;
        }

        .fashion-page-heading {
          margin-bottom: 35px;
        }

        .fashion-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .fashion-page-heading h1 {
          margin: 9px 0 0;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.045em;
        }

        .fashion-collection {
          margin-top: 38px;
        }

        .fashion-collection-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 17px;
          padding-bottom: 13px;
          border-bottom: 1px solid var(--line);
        }

        .fashion-collection-heading h2 {
          margin: 0;
          color: var(--text);
          font-size: 17px;
          font-weight: 850;
        }

        .fashion-category-arrow {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border: 1px solid var(--line);
          border-radius: 50%;
          background: var(--panel);
          color: var(--cyan);
          font-size: 22px;
          text-decoration: none;
          transition:
            background .2s ease,
            transform .2s ease;
        }

        .fashion-category-arrow:hover {
          background: rgba(56,223,245,.1);
          transform: translateX(2px);
        }

        .fashion-carousel-track {
          display: grid;
          grid-auto-columns: minmax(205px, 245px);
          grid-auto-flow: column;
          gap: 14px;
          overflow-x: auto;
          padding: 2px 2px 12px;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
          overscroll-behavior-inline: contain;
        }

        .fashion-carousel-track::-webkit-scrollbar {
          display: none;
        }

        .fashion-product-card {
          position: relative;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          scroll-snap-align: start;
        }

        .fashion-product-image {
          position: relative;
          display: grid;
          place-items: center;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .fashion-product-image img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .fashion-product-card:hover
        .fashion-product-image img {
          transform: scale(1.035);
        }

        .fashion-image-placeholder {
          color: var(--cyan);
          font-size: 48px;
        }

        .fashion-shop-overlay {
          position: absolute;
          right: 10px;
          bottom: 84px;
          left: 10px;
          z-index: 2;
          min-height: 39px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid rgba(76,227,160,.45);
          border-radius: 8px;
          background: rgba(4,19,27,.88);
          color: #a5f1d0;
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
          backdrop-filter: blur(8px);
        }

        .fashion-shop-overlay.disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .fashion-product-info {
          padding: 12px;
        }

        .fashion-product-name {
          display: block;
          min-height: 21px;
          overflow: hidden;
          color: var(--text);
          font-size: 13px;
          font-weight: 800;
          line-height: 1.5;
          text-decoration: none;
          text-overflow: ellipsis;
        }

        .fashion-price-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 7px;
        }

        .fashion-selling-price {
          color: var(--cyan);
          font-size: 13px;
          font-weight: 900;
        }

        .fashion-original-price {
          color: var(--muted);
          font-size: 10px;
          text-decoration: line-through;
        }

        .fashion-price-unavailable {
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-carousel-dots {
          display: flex;
          justify-content: center;
          gap: 7px;
          margin-top: 12px;
        }

        .fashion-carousel-dots button {
          width: 6px;
          height: 6px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: var(--line);
          cursor: pointer;
        }

        .fashion-carousel-dots button.active {
          width: 19px;
          background: var(--cyan);
        }

        .fashion-state,
        .fashion-empty {
          padding: 50px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .fashion-state h2,
        .fashion-empty h2 {
          color: var(--text);
          font-size: 19px;
        }

        .fashion-state button {
          margin-top: 12px;
          padding: 10px 16px;
          border: 1px solid var(--line);
          border-radius: 8px;
          background: var(--panel);
          color: var(--cyan);
          cursor: pointer;
        }

        .fashion-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .fashion-loader {
          display: block;
          width: 24px;
          height: 24px;
          margin: 0 auto 14px;
          border: 2px solid var(--line);
          border-top-color: var(--cyan);
          border-radius: 50%;
          animation: fashion-spin .8s linear infinite;
        }

        @keyframes fashion-spin {
          to { transform: rotate(360deg); }
        }

        .fashion-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 600px) {
          .fashion-main {
            padding: 25px 15px 55px;
          }

          .fashion-page-heading {
            margin-bottom: 27px;
          }

          .fashion-carousel-track {
            grid-auto-columns: minmax(205px, 78%);
            gap: 12px;
          }

          .fashion-collection {
            margin-top: 31px;
          }

          .fashion-footer {
            flex-direction: column;
            padding: 22px 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-page *,
          .fashion-page *::before,
          .fashion-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
