
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  type: string;
  shopUrl: string | null;
  image: string | null;
  imageAlt: string;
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

type ApiResponse = {
  success: boolean;
  message?: string;
  collections?: FashionCollection[];
};

function trackFashionShopClick(slug: string) {
  void fetch(
    `/api/fashion/products/${encodeURIComponent(slug)}/go`,
    {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
      },
    }
  ).catch(() => {
    // Analytics failure must never block the Affiliate URL.
  });
}

export default function FashionCollectionListingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [collection, setCollection] = useState<FashionCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCollection() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/fashion/collections", {
          method: "GET",
          cache: "no-store",
        });

        const data: ApiResponse = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Fashion Collection load করা যায়নি।"
          );
        }

        const found = (data.collections || []).find(
          (item) => item.slug === slug
        );

        if (!cancelled) {
          setCollection(found || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "একটি সমস্যা হয়েছে।"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (slug) void loadCollection();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <main className="collection-page">
      <header className="collection-header">
        <nav className="collection-nav">
          <Link href="/fashion" className="brand">
            DIMENSION <span>NEXUS</span>
          </Link>

          <Link href="/fashion" className="back-link">
            ← ALL COLLECTIONS
          </Link>
        </nav>

        <div className="collection-hero">
          <span className="eyebrow">DIMENSION NEXUS / FASHION</span>

          {loading ? (
            <h1>Loading Collection...</h1>
          ) : collection ? (
            <>
              <h1>{collection.name}</h1>
              {collection.description && (
                <p>{collection.description}</p>
              )}
              <span className="product-count">
                {collection.products.length} PRODUCTS
              </span>
            </>
          ) : (
            <h1>Collection Not Found</h1>
          )}
        </div>
      </header>

      <section className="collection-content">
        {loading ? (
          <div className="message">Loading Fashion products...</div>
        ) : error ? (
          <div className="message error">{error}</div>
        ) : !collection ? (
          <div className="message">
            এই Collection পাওয়া যায়নি অথবা এটি বর্তমানে Public নয়।
            <Link href="/fashion">Back to Fashion</Link>
          </div>
        ) : collection.products.length === 0 ? (
          <div className="message">
            এই Collection-এ এখনো কোনো Product নেই।
          </div>
        ) : (
          <div className="product-grid">
            {collection.products.map((product) => (
              <article className="product-card" key={product.id}>
                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="product-image"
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
                    <div className="image-placeholder">✦</div>
                  )}

                  <span className="image-view-label">VIEW PRODUCT ↗</span>
                </Link>

                <div className="product-info">
                  <Link
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="product-name"
                  >
                    {product.name}
                  </Link>

                  <div className="product-actions">
                    <Link
                      href={`/products/${encodeURIComponent(product.slug)}`}
                      className="view-button"
                    >
                      View
                    </Link>

                    {product.shopUrl ? (
                      <a
                        href={product.shopUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className="shop-button"
                        onClick={() => {
                          trackFashionShopClick(product.slug);
                        }}
                      >
                        Go to Shop <span>↗</span>
                      </a>
                    ) : (
                      <span
                        className="shop-button disabled"
                        aria-disabled="true"
                      >
                        Link Unavailable
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="collection-footer">
        <Link href="/fashion">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style jsx>{`
        .collection-page {
          min-height: 100vh;
          background: #04131b;
          color: #effaff;
          overflow: hidden;
        }

        .collection-header {
          background:
            radial-gradient(
              ellipse at 80% 20%,
              rgba(8, 145, 178, 0.18),
              transparent 48%
            ),
            linear-gradient(135deg, #071d29, #04131b);
          border-bottom: 1px solid rgba(103, 232, 249, 0.13);
        }

        .collection-nav {
          max-width: 1250px;
          margin: 0 auto;
          padding: 22px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .brand {
          color: #f0fdff;
          text-decoration: none;
          font-size: 17px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .brand span {
          color: #67e8f9;
        }

        .back-link {
          color: #a5f3fc;
          text-decoration: none;
          font-size: 11px;
          letter-spacing: 1px;
          font-weight: 800;
        }

        .collection-hero {
          max-width: 1250px;
          margin: 0 auto;
          padding: 55px 20px 65px;
        }

        .eyebrow {
          color: #67e8f9;
          font-size: 11px;
          letter-spacing: 3px;
          font-weight: 800;
        }

        .collection-hero h1 {
          margin: 15px 0 10px;
          font-size: clamp(32px, 6vw, 58px);
          line-height: 1.1;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .collection-hero p {
          max-width: 650px;
          color: #a8c4d0;
          line-height: 1.8;
          font-size: 14px;
        }

        .product-count {
          display: inline-block;
          margin-top: 14px;
          color: #67e8f9;
          font-size: 11px;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .collection-content {
          max-width: 1250px;
          min-height: 40vh;
          margin: 0 auto;
          padding: 38px 20px 75px;
        }

        .product-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fill,
            minmax(min(100%, 230px), 1fr)
          );
          gap: 22px;
        }

        .product-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid rgba(103, 232, 249, 0.15);
          border-radius: 15px;
          background: #0a202c;
          transition:
            transform 180ms ease,
            border-color 180ms ease;
        }

        .product-card:hover {
          transform: translateY(-4px);
          border-color: rgba(103, 232, 249, 0.5);
        }

        .product-image {
          display: block;
          position: relative;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: #102b39;
          text-decoration: none;
        }

        .product-image img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          transition: transform 350ms ease;
        }

        .product-card:hover .product-image img {
          transform: scale(1.045);
        }

        .image-placeholder {
          height: 100%;
          display: grid;
          place-items: center;
          color: #67e8f9;
          font-size: 50px;
        }

        .image-view-label {
          position: absolute;
          left: 12px;
          bottom: 12px;
          padding: 8px 10px;
          border-radius: 6px;
          background: rgba(4, 19, 27, 0.85);
          color: #a5f3fc;
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: 800;
        }

        .product-info {
          padding: 15px;
        }

        .product-name {
          display: block;
          min-height: 42px;
          color: #f0fdff;
          text-decoration: none;
          font-size: 15px;
          line-height: 1.5;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .product-actions {
          display: grid;
          grid-template-columns: 0.8fr 1.2fr;
          gap: 9px;
          margin-top: 14px;
        }

        .view-button,
        .shop-button {
          min-height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 9px;
          border-radius: 8px;
          text-decoration: none;
          text-align: center;
          font-size: 12px;
          font-weight: 800;
        }

        .view-button {
          border: 1px solid #286174;
          color: #a5f3fc;
          background: #102d3b;
        }

        .shop-button {
          border: 1px solid #0891b2;
          color: #04131b;
          background: #67e8f9;
        }

        .shop-button.disabled {
          color: #94a3b8;
          border-color: #334155;
          background: #172533;
          cursor: not-allowed;
        }

        .message {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 15px;
          min-height: 250px;
          color: #a8c4d0;
          text-align: center;
          line-height: 1.7;
        }

        .message a {
          color: #67e8f9;
          text-decoration: none;
        }

        .message.error {
          color: #fca5a5;
        }

        .collection-footer {
          padding: 28px 20px;
          border-top: 1px solid rgba(103, 232, 249, 0.13);
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          color: #7895a3;
          font-size: 11px;
        }

        .collection-footer a {
          color: #a5f3fc;
          text-decoration: none;
          font-weight: 900;
          letter-spacing: 1px;
        }

        @media (max-width: 600px) {
          .collection-nav {
            padding: 18px 15px;
          }

          .brand {
            font-size: 14px;
          }

          .back-link {
            font-size: 9px;
          }

          .collection-hero {
            padding: 42px 16px 48px;
          }

          .collection-content {
            padding: 25px 14px 55px;
          }

          .product-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }

          .product-info {
            padding: 10px;
          }

          .product-name {
            font-size: 13px;
          }

          .product-actions {
            grid-template-columns: 1fr;
            gap: 7px;
          }

          .view-button,
          .shop-button {
            min-height: 38px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .product-card,
          .product-image img {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
