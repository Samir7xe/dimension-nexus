
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type RelatedProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  type: string;
  isFeatured: boolean;
  isVerified: boolean;
  pricingModel: string | null;
  platforms: string[];
  averageRating: number | null;
  totalRatings: number;
  category: {
    name: string;
    slug: string;
  } | null;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  alternatives?: Array<{
    id: string;
    displayOrder: number;
    product: RelatedProduct;
  }>;
};

function getTypeLabel(type: string) {
  const labels: Record<string, string> = {
    ANDROID_APK: "Android App",
    PLAY_STORE_APP: "Play Store App",
    WEBSITE: "Website",
    WEB_APP: "Web App",
    ONLINE_TOOL: "Online Tool",
    DIGITAL_PRODUCT: "Digital Product",
  };

  return labels[type] || "Digital Product";
}

function RelatedProductsSkeleton() {
  return (
    <div
      className="related-products-grid related-skeleton-grid"
      aria-hidden="true"
    >
      {[0, 1, 2].map((item) => (
        <article
          className="related-product-card related-skeleton-card"
          key={item}
        >
          <div className="related-skeleton-top">
            <span className="related-skeleton related-skeleton-badge" />
            <span className="related-skeleton related-skeleton-badge small" />
          </div>

          <span className="related-skeleton related-skeleton-title" />
          <span className="related-skeleton related-skeleton-category" />

          <div className="related-skeleton-description">
            <span className="related-skeleton" />
            <span className="related-skeleton" />
            <span className="related-skeleton short" />
          </div>

          <div className="related-skeleton-meta">
            <span className="related-skeleton related-skeleton-meta-item" />
            <span className="related-skeleton related-skeleton-meta-item" />
          </div>

          <span className="related-skeleton related-skeleton-link" />
        </article>
      ))}
    </div>
  );
}

export default function ProductRelatedProducts({
  slug,
}: {
  slug: string;
}) {
  const [products, setProducts] = useState<RelatedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setProducts([]);

    async function loadAlternatives() {
      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(slug)}/alternatives`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = (await response.json()) as ApiResponse;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load related products."
          );
        }

        if (!controller.signal.aborted) {
          setProducts(
            (data.alternatives ?? []).map((item) => item.product)
          );
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        if (!controller.signal.aborted) {
          console.error("Related products loading failed:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAlternatives();

    return () => {
      controller.abort();
    };
  }, [slug]);

  return (
    <>
      {loading ? (
        <section
          className="related-products-section"
          aria-label="Loading related products"
          aria-busy="true"
        >
          <div className="related-heading">
            <span className="related-eyebrow">
              DISCOVER MORE
            </span>

            <h2>Related & Alternative Products</h2>

            <p>
              Explore other products selected for this product.
            </p>
          </div>

          <RelatedProductsSkeleton />
        </section>
      ) : products.length === 0 ? null : (
        <section className="related-products-section">
          <div className="related-heading">
            <span className="related-eyebrow">
              DISCOVER MORE
            </span>

            <h2>Related & Alternative Products</h2>

            <p>
              Explore other products selected for this product.
            </p>
          </div>

          <div className="related-products-grid">
            {products.map((product) => (
              <article
                className="related-product-card"
                key={product.id}
              >
                <div className="related-card-top">
                  <span className="related-type">
                    {getTypeLabel(product.type)}
                  </span>

                  {product.isVerified && (
                    <span className="verified-label">
                      ✓ Verified
                    </span>
                  )}
                </div>

                <h3>
                  <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                    {product.name}
                  </Link>
                </h3>

                {product.category?.name && (
                  <span className="related-category">
                    {product.category.name}
                  </span>
                )}

                {product.shortDescription && (
                  <p className="related-description">
                    {product.shortDescription}
                  </p>
                )}

                <div className="related-meta">
                  {product.averageRating !== null && (
                    <span>
                      ★ {product.averageRating.toFixed(1)}
                      {" "}({product.totalRatings})
                    </span>
                  )}

                  {product.pricingModel && (
                    <span>{product.pricingModel}</span>
                  )}
                </div>

                {product.platforms.length > 0 && (
                  <div className="related-platforms">
                    {product.platforms.slice(0, 4).map((platform) => (
                      <span key={platform}>{platform}</span>
                    ))}
                  </div>
                )}

                <Link
                  className="related-view-link"
                  href={`/products/${encodeURIComponent(product.slug)}`}
                >
                  View Product →
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      <style jsx>{`
        .related-products-section {
          width: 100%;
          margin-top: 40px;
          color: #e8f5ff;
        }

        .related-heading {
          margin-bottom: 20px;
        }

        .related-eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .related-heading h2 {
          margin: 8px 0;
          font-size: clamp(22px, 4vw, 29px);
        }

        .related-heading p {
          color: #9fb5c9;
          line-height: 1.6;
        }

        .related-products-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 230px), 1fr)
          );
          gap: 14px;
        }

        .related-product-card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          padding: 18px;
          border: 1px solid #24465f;
          border-radius: 14px;
          background: #0b2035;
        }

        .related-card-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .related-type,
        .verified-label {
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
        }

        .related-type {
          color: #b9d9e9;
          background: #17364e;
        }

        .verified-label {
          color: #9af0c1;
          background: #12382e;
        }

        .related-product-card h3 {
          margin: 15px 0 6px;
          font-size: 19px;
          overflow-wrap: anywhere;
        }

        .related-product-card h3 a {
          color: #e8f5ff;
          text-decoration: none;
        }

        .related-product-card h3 a:hover {
          color: #35d5e9;
        }

        .related-category {
          color: #35d5e9;
          font-size: 12px;
        }

        .related-description {
          display: -webkit-box;
          overflow: hidden;
          margin: 12px 0;
          color: #a9bfd0;
          font-size: 13px;
          line-height: 1.6;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 3;
        }

        .related-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: auto;
          color: #ffc857;
          font-size: 12px;
        }

        .related-platforms {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 12px;
        }

        .related-platforms span {
          padding: 4px 7px;
          border: 1px solid #31536e;
          border-radius: 5px;
          color: #b9d9e9;
          font-size: 10px;
        }

        .related-view-link {
          display: inline-block;
          margin-top: 17px;
          color: #35d5e9;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .related-view-link:hover {
          text-decoration: underline;
        }

        /* Related Products Skeleton */
        .related-skeleton-card {
          min-height: 225px;
        }

        .related-skeleton-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .related-skeleton {
          position: relative;
          display: block;
          overflow: hidden;
          border-radius: 6px;
          background: #18364d;
          isolation: isolate;
        }

        .related-skeleton::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(95, 205, 225, 0.15),
            transparent
          );
          animation: related-skeleton-shimmer 1.5s ease-in-out infinite;
        }

        .related-skeleton-badge {
          width: 92px;
          height: 23px;
          border-radius: 6px;
        }

        .related-skeleton-badge.small {
          width: 67px;
        }

        .related-skeleton-title {
          width: 76%;
          height: 21px;
          margin-top: 18px;
        }

        .related-skeleton-category {
          width: 38%;
          height: 12px;
          margin-top: 10px;
        }

        .related-skeleton-description {
          display: grid;
          gap: 8px;
          margin: 18px 0;
        }

        .related-skeleton-description span {
          width: 100%;
          height: 10px;
        }

        .related-skeleton-description span.short {
          width: 63%;
        }

        .related-skeleton-meta {
          display: flex;
          gap: 12px;
          margin-top: auto;
        }

        .related-skeleton-meta-item {
          width: 75px;
          height: 12px;
        }

        .related-skeleton-link {
          width: 105px;
          height: 13px;
          margin-top: 18px;
        }

        @keyframes related-skeleton-shimmer {
          100% {
            transform: translateX(100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .related-skeleton::after {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
