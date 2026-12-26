
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type WishlistProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  type: string;
  pricingModel: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  category: {
    name: string;
    slug: string;
  } | null;
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
};

type WishlistItem = {
  id: string;
  savedAt: string;
  product: WishlistProduct;
};

type WishlistResponse = {
  success?: boolean;
  message?: string;
  items?: WishlistItem[];
  total?: number;
  hasMore?: boolean;
};

const VISITOR_KEY = "dimension_nexus_visitor";

function getVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);

    if (!id) {
      id = `dn_${crypto.randomUUID().replace(/-/g, "")}`;
      localStorage.setItem(VISITOR_KEY, id);
    }

    return id;
  } catch {
    return null;
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently saved";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function WishlistSkeleton() {
  return (
    <section
      className="wishlist-grid"
      aria-label="Loading saved products"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <article className="product-card skeleton-card" key={index}>
          <div className="skeleton-top">
            <span className="skeleton-shimmer skeleton-type" />
            <span className="skeleton-shimmer skeleton-verified" />
          </div>

          <div className="skeleton-shimmer skeleton-title" />
          <div className="skeleton-shimmer skeleton-category" />

          <div className="skeleton-description">
            <span className="skeleton-shimmer" />
            <span className="skeleton-shimmer" />
            <span className="skeleton-shimmer short-line" />
          </div>

          <div className="skeleton-tags">
            <span className="skeleton-shimmer" />
            <span className="skeleton-shimmer" />
            <span className="skeleton-shimmer" />
          </div>

          <div className="skeleton-shimmer skeleton-date" />

          <div className="skeleton-actions">
            <span className="skeleton-shimmer" />
            <span className="skeleton-shimmer" />
          </div>
        </article>
      ))}
    </section>
  );
}

export default function WishlistPage() {
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWishlist = useCallback(
    async (id: string, requestedPage = 1, append = false) => {
      setError("");

      try {
        const response = await fetch(
          `/api/wishlist?visitorId=${encodeURIComponent(id)}&page=${requestedPage}`,
          { cache: "no-store" }
        );

        const data = (await response.json()) as WishlistResponse;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load your wishlist.");
        }

        const nextItems = data.items ?? [];

        setItems((current) =>
          append ? [...current, ...nextItems] : nextItems
        );
        setTotal(data.total ?? 0);
        setPage(data.items?.length ? requestedPage : 1);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your wishlist."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const id = getVisitorId();

    setVisitorId(id);

    if (!id) {
      setError("Browser storage is unavailable. Please enable site storage.");
      setLoading(false);
      return;
    }

    void loadWishlist(id);
  }, [loadWishlist]);

  async function removeProduct(slug: string) {
    if (!visitorId || removing) return;

    setRemoving(slug);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/wishlist`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId }),
        }
      );

      const data = (await response.json()) as WishlistResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not remove this product.");
      }

      setItems((current) =>
        current.filter((item) => item.product.slug !== slug)
      );
      setTotal((current) => Math.max(0, current - 1));
      setMessage("Product removed from your wishlist.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove this product."
      );
    } finally {
      setRemoving(null);
    }
  }

  return (
    <main className="wishlist-page">
      <div className="wishlist-container">
        <header className="wishlist-header">
          <span className="eyebrow">YOUR PERSONAL COLLECTION</span>
          <h1>My Wishlist <span>♥</span></h1>
          <p>
            All your saved products, collected in one place.
          </p>
          <div className="wishlist-count">
            {total} {total === 1 ? "Product" : "Products"} Saved
          </div>
        </header>

        {message && (
          <p className="success-message" role="status">{message}</p>
        )}

        {error && (
          <p className="error-message" role="alert">{error}</p>
        )}

        {loading ? (
          <WishlistSkeleton />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">♡</div>
            <h2>Your wishlist is empty</h2>
            <p>
              Explore products and save the ones you want to revisit.
            </p>
            <Link href="/discover" className="primary-button">
              Explore Products
            </Link>
          </div>
        ) : (
          <>
            <section className="wishlist-grid" aria-label="Saved products">
              {items.map(({ id, savedAt, product }) => (
                <article className="product-card" key={id}>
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
                      "Discover more about this product."}
                  </p>

                  {product.tags.length > 0 && (
                    <div className="tags">
                      {product.tags.slice(0, 4).map((tag) => (
                        <span key={tag.id}>{tag.name}</span>
                      ))}
                    </div>
                  )}

                  <p className="saved-date">
                    Saved on {formatDate(savedAt)}
                  </p>

                  <div className="card-actions">
                    <Link
                      href={`/products/${encodeURIComponent(product.slug)}`}
                      className="view-button"
                    >
                      View Product
                    </Link>

                    <button
                      type="button"
                      className="remove-button"
                      onClick={() => void removeProduct(product.slug)}
                      disabled={removing !== null}
                    >
                      {removing === product.slug ? "Removing..." : "♥ Remove"}
                    </button>
                  </div>
                </article>
              ))}
            </section>

            {hasMore && (
              <button
                type="button"
                className="load-more"
                onClick={() => {
                  if (visitorId) {
                    void loadWishlist(visitorId, page + 1, true);
                  }
                }}
                disabled={loading}
              >
                Load More Products
              </button>
            )}
          </>
        )}
      </div>

      <style jsx>{`
        .wishlist-page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .wishlist-container {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
        }

        .wishlist-header {
          margin-bottom: 32px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .wishlist-header h1 {
          margin: 10px 0;
          font-size: clamp(30px, 6vw, 46px);
        }

        .wishlist-header h1 span {
          color: #35d5e9;
        }

        .wishlist-header p,
        .description {
          color: #9fb5c9;
          line-height: 1.7;
        }

        .wishlist-count {
          display: inline-block;
          margin-top: 12px;
          padding: 8px 13px;
          border: 1px solid #28516a;
          border-radius: 20px;
          color: #9feaf3;
          background: #0c293c;
          font-size: 13px;
          font-weight: 700;
        }

        .wishlist-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .product-card {
          min-width: 0;
          padding: 20px;
          border: 1px solid #24445d;
          border-radius: 16px;
          background: linear-gradient(145deg, #102a40, #091b2c);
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

        .product-card h2 {
          margin: 17px 0 7px;
          overflow-wrap: anywhere;
          font-size: 21px;
        }

        .category {
          color: #35d5e9;
          font-size: 12px;
        }

        .description {
          min-height: 65px;
          margin: 13px 0;
          font-size: 13px;
        }

        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .tags span {
          padding: 5px 8px;
          border-radius: 5px;
          color: #b8cad9;
          background: #19344a;
          font-size: 10px;
        }

        .saved-date {
          margin: 15px 0;
          color: #829db3;
          font-size: 11px;
        }

        .card-actions {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
        }

        .view-button,
        .remove-button,
        .primary-button,
        .load-more {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          min-height: 40px;
          padding: 9px 12px;
          border: 0;
          border-radius: 8px;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .view-button,
        .primary-button,
        .load-more {
          color: #041725;
          background: #35d5e9;
        }

        .remove-button {
          color: #ffb4c1;
          background: #432333;
        }

        .remove-button:disabled,
        .load-more:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 12px;
          padding: 65px 20px;
          border: 1px dashed #31536e;
          border-radius: 16px;
          text-align: center;
          background: #0b2035;
        }

        .empty-icon {
          color: #35d5e9;
          font-size: 55px;
        }

        .empty-state p {
          max-width: 420px;
          color: #9fb5c9;
          line-height: 1.6;
        }

        .primary-button {
          margin-top: 8px;
          padding-inline: 20px;
        }

        .load-more {
          display: flex;
          margin: 28px auto 0;
          padding-inline: 25px;
        }

        .success-message,
        .error-message {
          margin: 14px 0;
          padding: 12px;
          border-radius: 8px;
        }

        .success-message {
          color: #a6f1c9;
          background: #123a31;
        }

        .error-message {
          color: #ffb4b4;
          background: #432333;
        }

        /* Wishlist content skeleton */
        .skeleton-card {
          overflow: hidden;
        }

        .skeleton-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .skeleton-shimmer {
          position: relative;
          display: block;
          overflow: hidden;
          border-radius: 6px;
          background: #19364c;
        }

        .skeleton-shimmer::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(105, 218, 235, 0.13),
            transparent
          );
          animation: skeleton-shimmer 1.5s ease-in-out infinite;
        }

        .skeleton-type {
          width: 85px;
          height: 22px;
        }

        .skeleton-verified {
          width: 72px;
          height: 22px;
        }

        .skeleton-title {
          width: 72%;
          height: 25px;
          margin: 17px 0 10px;
        }

        .skeleton-category {
          width: 35%;
          height: 13px;
        }

        .skeleton-description {
          display: grid;
          gap: 9px;
          margin: 17px 0;
        }

        .skeleton-description span {
          width: 100%;
          height: 11px;
        }

        .skeleton-description .short-line {
          width: 62%;
        }

        .skeleton-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .skeleton-tags span {
          width: 52px;
          height: 22px;
        }

        .skeleton-tags span:nth-child(2) {
          width: 68px;
        }

        .skeleton-tags span:nth-child(3) {
          width: 45px;
        }

        .skeleton-date {
          width: 55%;
          height: 12px;
          margin: 20px 0 15px;
        }

        .skeleton-actions {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
        }

        .skeleton-actions span {
          height: 40px;
          border-radius: 8px;
        }

        .skeleton-actions span:first-child {
          width: 100%;
        }

        .skeleton-actions span:last-child {
          width: 88px;
        }

        @keyframes skeleton-shimmer {
          100% {
            transform: translateX(100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .skeleton-shimmer::after {
            animation: none;
          }
        }

        @media (max-width: 850px) {
          .wishlist-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .wishlist-page {
            padding: 35px 14px 70px;
          }

          .wishlist-grid {
            grid-template-columns: 1fr;
          }

          .product-card {
            padding: 17px;
          }
        }
      `}</style>
    </main>
  );
}
