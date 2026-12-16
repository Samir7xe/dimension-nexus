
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
  sellingPrice?: string | number | null;
  originalPrice?: string | number | null;
  currency?: string | null;
  discountPercent?: number | null;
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

type ApiResponse = {
  success?: boolean;
  message?: string;
  products?: Product[];
  total?: number;
};

function formatPrice(
  value: string | number | null | undefined,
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
      currency: /^[A-Z]{3}$/.test(currency) ? currency : "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function ProductPrice({ product }: { product: Product }) {
  const currency = product.currency || "INR";

  const sellingPrice = formatPrice(
    product.sellingPrice,
    currency
  );

  const originalPrice = formatPrice(
    product.originalPrice,
    currency
  );

  const discount =
    typeof product.discountPercent === "number" &&
    Number.isFinite(product.discountPercent) &&
    product.discountPercent > 0
      ? Math.round(product.discountPercent)
      : null;

  if (!sellingPrice) return null;

  const showOriginalPrice =
    originalPrice !== null &&
    Number(product.originalPrice) > Number(product.sellingPrice);

  return (
    <div className="product-price">
      <strong className="selling-price">{sellingPrice}</strong>

      {showOriginalPrice && (
        <div className="price-details">
          <span className="original-price">
            {originalPrice}
          </span>

          {discount !== null && (
            <span className="discount-badge">
              {discount}% OFF
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function TrendingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTrending() {
      try {
        const response = await fetch(
          "/api/products?sort=trending&page=1&limit=48",
          { cache: "no-store" }
        );

        const data = (await response.json()) as ApiResponse;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load trending products."
          );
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
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadTrending();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="trending-page">
      <div className="trending-container">
        <header className="trending-header">
          <span className="eyebrow">
            WHAT PEOPLE ARE EXPLORING
          </span>

          <h1>
            Trending Products <span>↗</span>
          </h1>

          <p>
            Discover products gaining attention across Dimension Nexus.
          </p>
        </header>

        <div className="trending-summary">
          <span>Trending right now</span>
          <strong>{products.length} products shown</strong>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="loader" />
            <p>Finding trending products...</p>
          </div>
        ) : error ? (
          <div className="state-box error" role="alert">
            <h2>Unable to load trending products</h2>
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
            <div className="empty-icon">↗</div>

            <h2>No trending products yet</h2>

            <p>
              Products will appear here as they gain activity.
            </p>

            <Link href="/discover" className="action-link">
              Explore All Products
            </Link>
          </div>
        ) : (
          <section
            className="trending-grid"
            aria-label="Trending products"
          >
            {products.map((product, index) => (
              <article
                className="trending-card"
                key={product.id}
              >
                <div className="card-top">
                  <span className="rank">
                    #{index + 1}
                  </span>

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
                    "Explore this popular product."}
                </p>

                <ProductPrice product={product} />

                <div className="activity">
                  <div>
                    <strong>
                      {(
                        product._count?.views ?? 0
                      ).toLocaleString()}
                    </strong>
                    <span>Views</span>
                  </div>

                  <div>
                    <strong>
                      {(
                        product._count?.wishlists ?? 0
                      ).toLocaleString()}
                    </strong>
                    <span>Saves</span>
                  </div>

                  {product.rating && (
                    <div>
                      <strong>
                        {product.rating.average.toFixed(1)} ★
                      </strong>
                      <span>
                        {product.rating.count} reviews
                      </span>
                    </div>
                  )}
                </div>

                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="view-link"
                >
                  Explore Product →
                </Link>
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
        .trending-page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .trending-container {
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
        }

        .trending-header {
          margin-bottom: 32px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .trending-header h1 {
          margin: 10px 0;
          font-size: clamp(30px, 6vw, 46px);
        }

        .trending-header h1 span {
          color: #35d5e9;
        }

        .trending-header p {
          color: #9fb5c9;
          line-height: 1.7;
        }

        .trending-summary {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 18px;
          color: #9fb5c9;
          font-size: 13px;
        }

        .trending-summary strong {
          color: #35d5e9;
        }

        .trending-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .trending-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 20px;
          border: 1px solid #24445d;
          border-radius: 16px;
          background: linear-gradient(145deg, #102a40, #091b2c);
          transition: border-color .2s, transform .2s;
        }

        .trending-card:hover {
          border-color: #35d5e9;
          transform: translateY(-3px);
        }

        .card-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
        }

        .rank,
        .type-label,
        .verified {
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
        }

        .rank {
          color: #041725;
          background: #35d5e9;
        }

        .type-label {
          color: #9feaf3;
          background: #123b50;
        }

        .verified {
          color: #a6f1c9;
          background: #123a31;
        }

        .trending-card h2 {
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
          min-height: 60px;
          margin: 13px 0;
          color: #9fb5c9;
          font-size: 13px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .product-price {
          display: grid;
          gap: 7px;
          margin: 2px 0 12px;
        }

        .selling-price {
          color: #e8fbff;
          font-size: 19px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .price-details {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 9px;
        }

        .original-price {
          color: #829db3;
          font-size: 12px;
          text-decoration: line-through;
        }

        .discount-badge {
          padding: 4px 7px;
          border-radius: 5px;
          background: #123a31;
          color: #a6f1c9;
          font-size: 10px;
          font-weight: 800;
        }

        .activity {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          margin: 10px 0 18px;
          padding: 13px 0;
          border-top: 1px solid #24445d;
          border-bottom: 1px solid #24445d;
        }

        .activity div {
          display: grid;
          gap: 4px;
        }

        .activity strong {
          color: #d7f7fb;
          font-size: 14px;
        }

        .activity span {
          color: #829db3;
          font-size: 10px;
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
          to {
            transform: rotate(360deg);
          }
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
          .trending-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .trending-page {
            padding: 35px 14px 70px;
          }

          .trending-grid {
            grid-template-columns: 1fr;
          }

          .trending-card {
            padding: 17px;
          }
        }
      `}</style>
    </main>
  );
}
