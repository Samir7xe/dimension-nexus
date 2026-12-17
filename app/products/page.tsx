
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

type FashionImage = {
  fileUrl: string;
  altText: string | null;
};

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  type: string;
  shopUrl: string | null;
  image: string | null;
  imageAlt: string;
  sellingPrice: number | string | null;
  originalPrice: number | string | null;
  currency: string;
  gallery: FashionImage[];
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

function formatPrice(
  value: number | string | null | undefined,
  currency = "INR"
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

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

function getDiscount(
  sellingPrice: number | string | null,
  originalPrice: number | string | null
): number | null {
  if (
    sellingPrice === null ||
    originalPrice === null ||
    sellingPrice === "" ||
    originalPrice === ""
  ) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    original <= 0 ||
    selling < 0 ||
    original <= selling
  ) {
    return null;
  }

  return Math.round(((original - selling) / original) * 100);
}

function getProductImage(product: FashionProduct): string | null {
  if (product.image) {
    return product.image;
  }

  return product.gallery?.[0]?.fileUrl || null;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const response = await fetch("/api/fashion/collections", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Fashion products could not be loaded.");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.collections)) {
        throw new Error("Invalid Fashion products response.");
      }

      const collections: FashionCollection[] = data.collections;

      const uniqueProducts = new Map<string, FashionProduct>();

      for (const collection of collections) {
        if (!Array.isArray(collection.products)) continue;

        for (const product of collection.products) {
          if (!product?.id || !product?.slug) continue;

          if (!uniqueProducts.has(product.id)) {
            uniqueProducts.set(product.id, product);
          }
        }
      }

      const result = Array.from(uniqueProducts.values()).sort(
        (a, b) => a.displayOrder - b.displayOrder
      );

      setProducts(result);
    } catch {
      setError(true);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  return (
    <main className="fashion-grid-page">
      <div className="fashion-grid-sticky-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="fashion-grid-main">
        <header className="fashion-grid-heading">
          <span className="fashion-grid-eyebrow">
            DIMENSION NEXUS / FASHION
          </span>

          <h1>Fashion</h1>
        </header>

        {loading ? (
          <div className="fashion-grid-state" role="status">
            <span className="fashion-grid-loader" />
            Loading Fashion products...
          </div>
        ) : error ? (
          <div className="fashion-grid-state" role="alert">
            <h2>Unable to load products</h2>
            <p>
              Fashion products could not be loaded right now.
              Please try again.
            </p>

            <button
              type="button"
              onClick={() => void loadProducts()}
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="fashion-grid-empty">
            <span aria-hidden="true">✦</span>
            <h2>No Fashion Products Yet</h2>
            <p>
              Published Fashion products will appear here.
            </p>
          </div>
        ) : (
          <div className="fashion-product-grid">
            {products.map((product) => {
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
                  key={product.id}
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="fashion-grid-card"
                  aria-label={`View ${product.name}`}
                >
                  <div className="fashion-grid-image-wrap">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="fashion-grid-image"
                        src={image}
                        alt={product.imageAlt || product.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="fashion-grid-image-placeholder">
                        <span aria-hidden="true">✦</span>
                      </div>
                    )}

                    {discount !== null && (
                      <span className="fashion-grid-discount">
                        {discount}% OFF
                      </span>
                    )}
                  </div>

                  <div className="fashion-grid-product-info">
                    <h2>{product.name}</h2>

                    <div className="fashion-grid-pricing">
                      {sellingPrice ? (
                        <span className="fashion-grid-selling-price">
                          {sellingPrice}
                        </span>
                      ) : (
                        <span className="fashion-grid-price-unavailable">
                          Price unavailable
                        </span>
                      )}

                      {originalPrice && discount !== null && (
                        <span className="fashion-grid-original-price">
                          {originalPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <footer className="fashion-grid-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .fashion-grid-page {
          min-height: 100vh;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 88% 10%,
              var(--aurora-one),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 58%,
              var(--aurora-two),
              transparent 36%
            ),
            var(--bg);
        }

        .fashion-grid-sticky-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .fashion-grid-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 30px 22px 70px;
        }

        .fashion-grid-heading {
          margin-bottom: 25px;
        }

        .fashion-grid-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .fashion-grid-heading h1 {
          margin: 9px 0 0;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.045em;
        }

        .fashion-product-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .fashion-grid-card {
          display: block;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: var(--surface-card);
          color: inherit;
          text-decoration: none;
          transition:
            border-color .2s ease,
            transform .2s ease;
        }

        .fashion-grid-card:hover {
          border-color: rgba(56,223,245,.55);
          transform: translateY(-2px);
        }

        .fashion-grid-image-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .fashion-grid-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .fashion-grid-card:hover .fashion-grid-image {
          transform: scale(1.035);
        }

        .fashion-grid-image-placeholder {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          background: var(--surface-card);
          color: var(--cyan);
          font-size: 34px;
        }

        .fashion-grid-discount {
          position: absolute;
          top: 9px;
          left: 9px;
          padding: 5px 7px;
          border: 1px solid rgba(76,227,160,.35);
          border-radius: 6px;
          background: rgba(4,19,27,.82);
          color: #86f5b8;
          font-size: 8px;
          font-weight: 900;
          backdrop-filter: blur(8px);
        }

        .fashion-grid-product-info {
          padding: 11px 10px 13px;
        }

        .fashion-grid-product-info h2 {
          display: -webkit-box;
          min-height: 20px;
          margin: 0 0 7px;
          overflow: hidden;
          color: var(--text);
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
          overflow-wrap: anywhere;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .fashion-grid-pricing {
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 6px;
        }

        .fashion-grid-selling-price {
          color: var(--cyan);
          font-size: 12px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .fashion-grid-original-price {
          color: var(--muted);
          font-size: 9px;
          text-decoration: line-through;
          overflow-wrap: anywhere;
        }

        .fashion-grid-price-unavailable {
          color: var(--muted);
          font-size: 9px;
        }

        .fashion-grid-state,
        .fashion-grid-empty {
          padding: 48px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--surface);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .fashion-grid-state h2,
        .fashion-grid-empty h2 {
          color: var(--text);
          font-size: 18px;
        }

        .fashion-grid-state button {
          margin-top: 12px;
          padding: 10px 17px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .fashion-grid-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .fashion-grid-loader {
          display: block;
          width: 24px;
          height: 24px;
          margin: 0 auto 14px;
          border: 2px solid var(--line);
          border-top-color: var(--cyan);
          border-radius: 50%;
          animation: fashion-grid-spin .8s linear infinite;
        }

        @keyframes fashion-grid-spin {
          to { transform: rotate(360deg); }
        }

        .fashion-grid-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-grid-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 700px) {
          .fashion-grid-main {
            padding: 24px 13px 55px;
          }

          .fashion-product-grid {
            gap: 8px;
          }

          .fashion-grid-card {
            border-radius: 8px;
          }

          .fashion-grid-product-info {
            padding: 8px 7px 10px;
          }

          .fashion-grid-product-info h2 {
            font-size: 10px;
          }

          .fashion-grid-selling-price {
            font-size: 10px;
          }

          .fashion-grid-original-price {
            font-size: 8px;
          }

          .fashion-grid-discount {
            top: 5px;
            left: 5px;
            padding: 4px 5px;
            font-size: 7px;
          }

          .fashion-grid-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (max-width: 350px) {
          .fashion-product-grid {
            gap: 5px;
          }

          .fashion-grid-product-info h2 {
            font-size: 9px;
          }

          .fashion-grid-selling-price {
            font-size: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-grid-page *,
          .fashion-grid-page *::before,
          .fashion-grid-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
