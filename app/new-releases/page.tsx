"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  type: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  publishedAt?: string | null;
  category?: {
    name: string;
    slug: string;
  } | null;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  products?: Product[];
  total?: number;
};

export default function NewReleasesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch(
          "/api/products?sort=newest&page=1&limit=48",
          { cache: "no-store" }
        );

        const data = (await response.json()) as ApiResponse;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load new releases.");
        }

        if (active) {
          setProducts(data.products ?? []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  function formatDate(value?: string | null) {
    if (!value) return "Recently published";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Recently published";

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  return (
    <main className="releases-page">
      <div className="releases-container">
        <header className="releases-header">
          <span className="eyebrow">FRESH FROM DIMENSION NEXUS</span>
          <h1>New Releases <span>✦</span></h1>
          <p>
            Discover the latest apps, websites, tools and digital products.
          </p>
        </header>

        <div className="releases-summary">
          <span>Recently published products</span>
          <strong>{products.length} shown</strong>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="loader" />
            <p>Finding the latest releases...</p>
          </div>
        ) : error ? (
          <div className="state-box error" role="alert">
            <h2>Unable to load releases</h2>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="state-box">
            <div className="empty-icon">✦</div>
            <h2>No new releases yet</h2>
            <p>Newly published products will appear here.</p>
            <Link href="/discover" className="action-link">
              Explore All Products
            </Link>
          </div>
        ) : (
          <section className="release-grid" aria-label="New releases">
            {products.map((product) => (
              <article className="release-card" key={product.id}>
                <div className="card-top">
                  <span className="type-label">
                    {product.type.replaceAll("_", " ")}
                  </span>

                  {product.isVerified && (
                    <span className="verified">✓ Verified</span>
                  )}
                </div>

                <h2>{product.name}</h2>

                {product.category && (
                  <span className="category">
                    {product.category.name}
                  </span>
                )}

                <p className="description">
                  {product.shortDescription ||
                    "Explore this newly published product."}
                </p>

                <div className="card-bottom">
                  <span className="date">
                    Published: {formatDate(product.publishedAt)}
                  </span>

                  <Link
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="view-link"
                  >
                    See More →
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        <div className="browse-more">
          <Link href="/discover">Browse All Products →</Link>
        </div>
      </div>

      <style jsx>{`
        .releases-page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .releases-container {
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
        }

        .releases-header {
          margin-bottom: 32px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .releases-header h1 {
          margin: 10px 0;
          font-size: clamp(30px, 6vw, 46px);
        }

        .releases-header h1 span {
          color: #35d5e9;
        }

        .releases-header p {
          color: #9fb5c9;
          line-height: 1.7;
        }

        .releases-summary {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 18px;
          color: #9fb5c9;
          font-size: 13px;
        }

        .releases-summary strong {
          color: #35d5e9;
        }

        .release-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .release-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 20px;
          border: 1px solid #24445d;
          border-radius: 16px;
          background: linear-gradient(145deg, #102a40, #091b2c);
          transition: border-color .2s, transform .2s;
        }

        .release-card:hover {
          border-color: #35d5e9;
          transform: translateY(-3px);
        }

        .card-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .type-label,
        .verified {
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
        }

        .type-label {
          color: #9feaf3;
          background: #123b50;
        }

        .verified {
          color: #a6f1c9;
          background: #123a31;
        }

        .release-card h2 {
          margin: 18px 0 7px;
          overflow-wrap: anywhere;
          font-size: 21px;
        }

        .category {
          color: #35d5e9;
          font-size: 12px;
        }

        .description {
          flex: 1;
          min-height: 65px;
          margin: 13px 0 20px;
          color: #9fb5c9;
          font-size: 13px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .card-bottom {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 13px;
          border-top: 1px solid #24445d;
        }

        .date {
          color: #829db3;
          font-size: 11px;
        }

        .view-link,
        .action-link {
          color: #35d5e9;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .view-link:hover,
        .browse-more a:hover {
          text-decoration: underline;
        }

        .state-box {
          display: grid;
          justify-items: center;
          gap: 12px;
          padding: 60px 20px;
          border: 1px dashed #31536e;
          border-radius: 16px;
          text-align: center;
          background: #0b2035;
        }

        .state-box p {
          color: #9fb5c9;
          line-height: 1.6;
        }

        .empty-icon {
          color: #35d5e9;
          font-size: 48px;
        }

        .state-box button {
          padding: 10px 18px;
          border: 0;
          border-radius: 8px;
          color: #041725;
          background: #35d5e9;
          font-weight: 800;
          cursor: pointer;
        }

        .error {
          color: #ffb4b4;
        }

        .loader {
          width: 28px;
          height: 28px;
          border: 3px solid #31536e;
          border-top-color: #35d5e9;
          border-radius: 50%;
          animation: spin .8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .browse-more {
          margin-top: 30px;
          text-align: center;
        }

        .browse-more a {
          color: #35d5e9;
          font-weight: 800;
          text-decoration: none;
        }

        @media (max-width: 850px) {
          .release-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .releases-page {
            padding: 35px 14px 70px;
          }

          .release-grid {
            grid-template-columns: 1fr;
          }

          .release-card {
            padding: 17px;
          }
        }
      `}</style>
    </main>
  );
}
