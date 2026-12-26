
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
  category?: {
    name: string;
    slug: string;
  } | null;
  rating?: {
    average: number;
    count: number;
  };
  _count?: {
    views: number;
    downloadEvents: number;
    wishlists: number;
  };
};

function FeaturedSkeleton() {
  return (
    <section
      className="featured-grid"
      aria-label="Loading featured products"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <article className="featured-card skeleton-card" key={index}>
          <div className="card-top">
            <span className="skeleton skeleton-badge" />
            <span className="skeleton skeleton-badge small" />
          </div>

          <div className="skeleton skeleton-title" />

          <div className="product-meta">
            <span className="skeleton skeleton-meta" />
            <span className="skeleton skeleton-meta short" />
          </div>

          <div className="skeleton skeleton-description" />
          <div className="skeleton skeleton-description second" />

          <div className="card-bottom">
            <span className="skeleton skeleton-number" />
            <span className="skeleton skeleton-link" />
          </div>
        </article>
      ))}
    </section>
  );
}

export default function FeaturedPage() {
  const {
    products: cachedProducts,
    productsReady,
    productsError,
    refreshAll,
  } = useProductData();

  const products = useMemo(() => {
    return (cachedProducts as Product[])
      .filter((product) => product.isFeatured === true)
      .sort((a, b) => {
        const downloadsDifference =
          (b._count?.downloadEvents ?? 0) -
          (a._count?.downloadEvents ?? 0);

        if (downloadsDifference !== 0) {
          return downloadsDifference;
        }

        return (
          (b._count?.views ?? 0) -
          (a._count?.views ?? 0)
        );
      })
      .slice(0, 48);
  }, [cachedProducts]);

  const loading = !productsReady && !productsError;

  const error = productsError
    ? "Could not load featured products."
    : "";

  return (
    <main className="featured-page">
      <div className="featured-container">
        <header className="featured-header">
          <span className="eyebrow">
            HANDPICKED BY DIMENSION NEXUS
          </span>

          <h1>
            Featured Products <span>✦</span>
          </h1>

          <p>
            Explore products specially selected by our administration.
          </p>
        </header>

        <div className="featured-summary">
          <span>Our featured collection</span>
          <strong>{products.length} products shown</strong>
        </div>

        {loading ? (
          <FeaturedSkeleton />
        ) : error ? (
          <div className="state-box error" role="alert">
            <h2>Unable to load featured products</h2>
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

            <h2>No featured products yet</h2>

            <p>
              Products selected by the admin will appear here.
            </p>

            <Link href="/discover" className="action-link">
              Explore All Products
            </Link>
          </div>
        ) : (
          <section
            className="featured-grid"
            aria-label="Featured products"
          >
            {products.map((product, index) => (
              <article className="featured-card" key={product.id}>
                <div className="card-top">
                  <span className="featured-label">
                    ✦ FEATURED
                  </span>

                  {product.isVerified && (
                    <span className="verified">
                      ✓ Verified
                    </span>
                  )}
                </div>

                <h2>{product.name}</h2>

                <div className="product-meta">
                  <span>
                    {product.type.replaceAll("_", " ")}
                  </span>

                  {product.category && (
                    <span>{product.category.name}</span>
                  )}
                </div>

                <p className="description">
                  {product.shortDescription ||
                    "Discover this handpicked product."}
                </p>

                {product.rating && product.rating.count > 0 && (
                  <div className="rating">
                    ★ {product.rating.average.toFixed(1)}
                    <span>
                      ({product.rating.count} reviews)
                    </span>
                  </div>
                )}

                <div className="card-bottom">
                  <span className="collection-number">
                    Collection #{index + 1}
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
        .featured-page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .featured-container {
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
        }

        .featured-header {
          margin-bottom: 32px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .featured-header h1 {
          margin: 10px 0;
          font-size: clamp(30px, 6vw, 46px);
        }

        .featured-header h1 span {
          color: #35d5e9;
        }

        .featured-header p {
          color: #9fb5c9;
          line-height: 1.7;
        }

        .featured-summary {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 18px;
          color: #9fb5c9;
          font-size: 13px;
        }

        .featured-summary strong {
          color: #35d5e9;
        }

        .featured-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .featured-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 21px;
          border: 1px solid #31566b;
          border-radius: 16px;
          background: linear-gradient(145deg, #123149, #091b2c);
          transition: border-color .2s, transform .2s;
        }

        .featured-card:hover {
          border-color: #35d5e9;
          transform: translateY(-3px);
        }

        .card-top {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }

        .featured-label,
        .verified {
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 900;
        }

        .featured-label {
          color: #06202c;
          background: #35d5e9;
        }

        .verified {
          color: #a6f1c9;
          background: #123a31;
        }

        .featured-card h2 {
          margin: 19px 0 10px;
          overflow-wrap: anywhere;
          font-size: 21px;
        }

        .product-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .product-meta span {
          padding: 5px 8px;
          border-radius: 6px;
          color: #9feaf3;
          background: #123b50;
          font-size: 10px;
        }

        .description {
          flex: 1;
          min-height: 65px;
          margin: 15px 0;
          color: #9fb5c9;
          font-size: 13px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .rating {
          margin-bottom: 14px;
          color: #f7cf72;
          font-size: 13px;
          font-weight: 800;
        }

        .rating span {
          margin-left: 7px;
          color: #829db3;
          font-size: 11px;
          font-weight: 400;
        }

        .card-bottom {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding-top: 14px;
          border-top: 1px solid #24445d;
        }

        .collection-number {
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

        .skeleton-badge {
          width: 85px;
          height: 22px;
          border-radius: 6px;
        }

        .skeleton-badge.small {
          width: 65px;
        }

        .skeleton-title {
          width: 78%;
          height: 22px;
          margin: 19px 0 12px;
        }

        .skeleton-meta {
          width: 76px;
          height: 22px;
          border-radius: 6px;
        }

        .skeleton-meta.short {
          width: 58px;
        }

        .skeleton-description {
          width: 100%;
          height: 10px;
          margin-top: 15px;
        }

        .skeleton-description.second {
          width: 68%;
          margin-top: 9px;
          margin-bottom: 18px;
        }

        .skeleton-number {
          width: 105px;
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
          .featured-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .featured-page {
            padding: 35px 14px 70px;
          }

          .featured-grid {
            grid-template-columns: 1fr;
          }

          .featured-card {
            padding: 17px;
          }
        }
      `}</style>
    </main>
  );
}
