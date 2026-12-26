
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useProductData } from "@/components/ProductDataProvider";

type Product = {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  type: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  publishedAt?: string | null;
  createdAt?: string | null;
  category?: {
    name: string;
    slug: string;
  } | null;
};

function ReleasesSkeleton() {
  return (
    <section
      className="release-grid"
      aria-label="Loading new releases"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <article className="release-card skeleton-card" key={index}>
          <div className="card-top">
            <span className="skeleton skeleton-type" />
            <span className="skeleton skeleton-verified" />
          </div>

          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-category" />
          <div className="skeleton skeleton-description" />
          <div className="skeleton skeleton-description short" />

          <div className="card-bottom">
            <span className="skeleton skeleton-date" />
            <span className="skeleton skeleton-link" />
          </div>
        </article>
      ))}
    </section>
  );
}

export default function NewReleasesPage() {
  const {
    products: cachedProducts,
    productsReady,
    productsError,
    refreshAll,
  } = useProductData();

  const products = useMemo(() => {
    return [...(cachedProducts as Product[])]
      .sort((a, b) => {
        const publishedDifference =
          new Date(b.publishedAt ?? 0).getTime() -
          new Date(a.publishedAt ?? 0).getTime();

        if (publishedDifference !== 0) {
          return publishedDifference;
        }

        return (
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime()
        );
      })
      .slice(0, 48);
  }, [cachedProducts]);

  const loading = !productsReady && !productsError;

  const error = productsError
    ? "Could not load new releases."
    : "";

  function formatDate(value?: string | null) {
    if (!value) return "Recently published";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Recently published";
    }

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
          <span className="eyebrow">
            FRESH FROM DIMENSION NEXUS
          </span>

          <h1>
            New Releases <span>✦</span>
          </h1>

          <p>
            Discover the latest apps, websites, tools and digital products.
          </p>
        </header>

        <div className="releases-summary">
          <span>Recently published products</span>
          <strong>{products.length} shown</strong>
        </div>

        {loading ? (
          <ReleasesSkeleton />
        ) : error ? (
          <div className="state-box error" role="alert">
            <h2>Unable to load releases</h2>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void refreshAll()}
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="state-box">
            <div className="empty-icon">✦</div>

            <h2>No new releases yet</h2>

            <p>
              Newly published products will appear here.
            </p>

            <Link href="/discover" className="action-link">
              Explore All Products
            </Link>
          </div>
        ) : (
          <section
            className="release-grid"
            aria-label="New releases"
          >
            {products.map((product) => (
              <article className="release-card" key={product.id}>
                <div className="card-top">
                  <span className="type-label">
                    {product.type.replaceAll("_", " ")}
                  </span>

                  {product.isVerified && (
                    <span className="verified">
                      ✓ Verified
                    </span>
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
          <Link href="/discover">
            Browse All Products →
          </Link>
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

        .skeleton-card {
          pointer-events: none;
        }

        .skeleton {
          position: relative;
          display: block;
          overflow: hidden;
          border-radius: 7px;
          background: #1b3b50;
        }

        .skeleton::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(91, 210, 230, 0.13),
            transparent
          );
          animation: skeleton-shimmer 1.5s ease-in-out infinite;
        }

        .skeleton-type {
          width: 90px;
          height: 22px;
        }

        .skeleton-verified {
          width: 65px;
          height: 22px;
        }

        .skeleton-title {
          width: 78%;
          height: 22px;
          margin: 18px 0 10px;
        }

        .skeleton-category {
          width: 85px;
          height: 11px;
        }

        .skeleton-description {
          width: 100%;
          height: 10px;
          margin-top: 17px;
        }

        .skeleton-description.short {
          width: 68%;
          margin-top: 9px;
          margin-bottom: 18px;
        }

        .skeleton-date {
          width: 125px;
          height: 11px;
        }

        .skeleton-link {
          width: 75px;
          height: 13px;
        }

        @keyframes skeleton-shimmer {
          100% {
            transform: translateX(100%);
          }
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
