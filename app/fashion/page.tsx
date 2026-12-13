"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  type: string;
  logo: {
    fileUrl: string;
    altText: string | null;
  } | null;
  category: {
    name: string;
    slug: string;
  } | null;
};

export default function FashionPage() {
  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadFashionProducts() {
      try {
        const response = await fetch(
          "/api/products?category=fashion&limit=100",
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Fashion products could not be loaded.");
        }

        const data = await response.json();

        if (!active) return;

        if (data.success && Array.isArray(data.products)) {
          setProducts(data.products);
        } else {
          setProducts([]);
          setError(true);
        }
      } catch {
        if (active) {
          setError(true);
          setProducts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFashionProducts();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="fashion-page">
      <header className="fashion-header">
        <Link href="/" className="fashion-back">
          ← DIMENSION NEXUS
        </Link>

        <span className="fashion-eyebrow">
          DIMENSION NEXUS / FASHION
        </span>

        <h1>
          Fashion <span>Collection</span>
        </h1>

        <p>
          Discover fashion products and explore collections
          from Dimension Nexus.
        </p>
      </header>

      <section className="fashion-products">
        <div className="fashion-section-heading">
          <div>
            <span>THE COLLECTION</span>
            <h2>Explore Fashion</h2>
          </div>

          <Link href="/products">All Products ↗</Link>
        </div>

        {loading ? (
          <div className="fashion-message" role="status">
            Loading fashion products...
          </div>
        ) : error ? (
          <div className="fashion-message" role="alert">
            Fashion products could not be loaded. Please try again later.
          </div>
        ) : products.length === 0 ? (
          <div className="fashion-empty">
            <div className="fashion-empty-icon">✦</div>
            <h2>Something New Is Coming</h2>
            <p>
              Fashion products will appear here when they are
              published in the Fashion category.
            </p>
            <Link href="/products">Explore Other Products</Link>
          </div>
        ) : (
          <div className="fashion-grid">
            {products.map((product) => (
              <article className="fashion-product-card" key={product.id}>
                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="fashion-product-image"
                  aria-label={`View ${product.name}`}
                >
                  {product.logo?.fileUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.logo.fileUrl}
                      alt={product.logo.altText || product.name}
                      loading="lazy"
                    />
                  ) : (
                    <span className="fashion-product-placeholder">✦</span>
                  )}
                </Link>

                <div className="fashion-product-info">
                  <span className="fashion-product-category">
                    {product.category?.name || "FASHION"}
                  </span>

                  <h3>{product.name}</h3>

                  {(product.shortDescription || product.description) && (
                    <p>
                      {product.shortDescription || product.description}
                    </p>
                  )}

                  <Link
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="fashion-product-link"
                  >
                    View Product <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="fashion-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .fashion-page {
          min-height: 100vh;
          padding: 0;
          color: #f0fbfa;
          background:
            radial-gradient(ellipse at 85% 10%, rgba(14,106,113,.14), transparent 35%),
            #04131b;
        }

        .fashion-header {
          padding: 35px max(22px, calc((100% - 1180px) / 2)) 65px;
          border-bottom: 1px solid rgba(169,220,220,.12);
          background: linear-gradient(145deg, rgba(10,38,49,.8), rgba(4,19,27,.4));
        }

        .fashion-back {
          display: inline-block;
          margin-bottom: 55px;
          color: #9bb4b9;
          font-size: 11px;
          font-weight: 700;
        }

        .fashion-eyebrow,
        .fashion-section-heading > div > span {
          color: #6fcac1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        .fashion-header h1 {
          margin: 17px 0 12px;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 68px);
          line-height: 1.08;
          letter-spacing: -.055em;
        }

        .fashion-header h1 span {
          color: #38dff5;
        }

        .fashion-header > p {
          max-width: 510px;
          margin: 0;
          color: #9bb4b9;
          font-size: 13px;
          line-height: 1.8;
        }

        .fashion-products {
          width: min(1180px, 100%);
          margin: 0 auto;
          padding: 65px 22px 90px;
        }

        .fashion-section-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 30px;
        }

        .fashion-section-heading h2 {
          margin: 10px 0 0;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 36px);
        }

        .fashion-section-heading > a {
          color: #7ce0ce;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .fashion-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }

        .fashion-product-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid rgba(169,220,220,.14);
          border-radius: 13px;
          background: linear-gradient(145deg, #0a2631, #061923);
          transition: transform .25s ease, border-color .25s ease;
        }

        .fashion-product-card:hover {
          transform: translateY(-4px);
          border-color: rgba(56,223,245,.4);
        }

        .fashion-product-image {
          height: 220px;
          display: grid;
          place-items: center;
          overflow: hidden;
          background: #071d27;
        }

        .fashion-product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .fashion-product-placeholder {
          color: #38dff5;
          font-size: 50px;
        }

        .fashion-product-info {
          padding: 19px;
        }

        .fashion-product-category {
          color: #6fcac1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .12em;
        }

        .fashion-product-info h3 {
          margin: 10px 0 7px;
          font-size: 17px;
        }

        .fashion-product-info p {
          min-height: 42px;
          margin: 0;
          color: #9bb4b9;
          font-size: 11px;
          line-height: 1.8;
        }

        .fashion-product-link {
          display: inline-flex;
          gap: 9px;
          margin-top: 17px;
          color: #7ce0ce;
          font-size: 11px;
          font-weight: 800;
        }

        .fashion-message,
        .fashion-empty {
          padding: 55px 20px;
          border: 1px solid rgba(169,220,220,.14);
          border-radius: 14px;
          background: rgba(10,38,49,.65);
          color: #9bb4b9;
          text-align: center;
          line-height: 1.8;
        }

        .fashion-empty-icon {
          color: #38dff5;
          font-size: 42px;
        }

        .fashion-empty h2 {
          margin: 12px 0 8px;
          color: #f0fbfa;
          font-family: "Space Grotesk", sans-serif;
          font-size: 25px;
        }

        .fashion-empty p {
          max-width: 430px;
          margin: 0 auto;
          font-size: 12px;
        }

        .fashion-empty a {
          display: inline-flex;
          margin-top: 22px;
          padding: 12px 17px;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 7px;
          color: #a8edf1;
          font-size: 11px;
          font-weight: 800;
        }

        .fashion-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 25px max(22px, calc((100% - 1180px) / 2));
          border-top: 1px solid rgba(169,220,220,.12);
          color: #9bb4b9;
          font-size: 10px;
        }

        .fashion-footer a {
          color: #7ce0ce;
          font-weight: 800;
        }

        @media (max-width: 760px) {
          .fashion-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .fashion-product-image {
            height: 180px;
          }
        }

        @media (max-width: 480px) {
          .fashion-header {
            padding: 25px 20px 45px;
          }

          .fashion-back {
            margin-bottom: 42px;
          }

          .fashion-products {
            padding: 45px 16px 65px;
          }

          .fashion-grid {
            grid-template-columns: 1fr;
          }

          .fashion-product-image {
            height: 230px;
          }

          .fashion-footer {
            flex-direction: column;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-product-card {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
                   }
                                                        
