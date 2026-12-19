
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export type RecentProduct = {
  id: string;
  name: string;
  slug: string;
  type?: string | null;
  shortDescription?: string | null;
  viewedAt: number;
};

const STORAGE_KEY = "dimension_nexus_recently_viewed_v1";
const MAX_ITEMS = 12;

type Props = {
  currentProduct?: Omit<RecentProduct, "viewedAt">;
  title?: string;
  limit?: number;
};

export default function RecentlyViewed({
  currentProduct,
  title = "Recently Viewed",
  limit = MAX_ITEMS,
}: Props) {
  const [products, setProducts] = useState<RecentProduct[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      let items: RecentProduct[] = [];

      if (stored) {
        const parsed: unknown = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          items = parsed.filter(
            (item): item is RecentProduct =>
              item &&
              typeof item.id === "string" &&
              typeof item.name === "string" &&
              typeof item.slug === "string" &&
              typeof item.viewedAt === "number"
          );
        }
      }

      if (currentProduct) {
        const updated: RecentProduct = {
          ...currentProduct,
          viewedAt: Date.now(),
        };

        items = [
          updated,
          ...items.filter((item) => item.id !== currentProduct.id),
        ].slice(0, MAX_ITEMS);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      }

      setProducts(items);
    } catch (error) {
      console.error("Recently viewed storage error:", error);
      setProducts([]);
    }
  }, [
    currentProduct?.id,
    currentProduct?.name,
    currentProduct?.slug,
    currentProduct?.type,
    currentProduct?.shortDescription,
  ]);

  const visibleProducts = products.slice(
    0,
    Math.max(1, limit)
  );

  return (
    <section
      className="recent-section"
      aria-label="Recently viewed products"
    >
      <div className="recent-heading">
        <span className="recent-heading-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </span>

        <h2>{title}</h2>

        <span className="recent-count">
          {products.length}
        </span>
      </div>

      {visibleProducts.length === 0 ? (
        <p className="recent-empty">
          <span aria-hidden="true">◷</span>
          Recently viewed products will appear here.
        </p>
      ) : (
        <div className="recent-list">
          {visibleProducts.map((product) => (
            <Link
              href={`/products/${encodeURIComponent(product.slug)}`}
              className="recent-item"
              key={product.id}
              aria-label={`Open ${product.name}`}
            >
              <span className="recent-product-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="3" width="16" height="18" rx="2.5" />
                  <path d="M8 8h8M8 12h8M8 16h5" />
                </svg>
              </span>

              <span className="recent-product-info">
                <span className="recent-product-name">
                  {product.name}
                </span>
                <span className="recent-product-type">
                  {(product.type || "PRODUCT").replaceAll("_", " ")}
                </span>
              </span>

              <span className="recent-open-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      )}

      <style jsx>{`
        .recent-section {
          width: 100%;
          max-width: 350px;
          margin: 10px auto 0;
          padding: 10px;
          overflow: hidden;
          border: 1px solid var(--line, #244454);
          border-radius: 11px;
          color: var(--text, #e8f5ff);
          background: var(--panel, #0b2035);
        }

        .recent-heading {
          min-height: 28px;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .recent-heading-icon {
          display: grid;
          width: 25px;
          height: 25px;
          flex: 0 0 25px;
          place-items: center;
          border-radius: 7px;
          color: var(--cyan, #35d5e9);
          background: rgba(53, 213, 233, 0.1);
        }

        .recent-heading h2 {
          min-width: 0;
          flex: 1;
          margin: 0;
          font-size: 12px;
          font-weight: 800;
        }

        .recent-count {
          min-width: 21px;
          height: 21px;
          display: grid;
          place-items: center;
          padding: 0 5px;
          border-radius: 20px;
          color: var(--cyan, #35d5e9);
          background: rgba(53, 213, 233, 0.1);
          font-size: 10px;
          font-weight: 800;
        }

        .recent-list {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .recent-item {
          min-width: 0;
          min-height: 42px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 8px;
          border: 1px solid var(--line, #294b62);
          border-radius: 8px;
          color: inherit;
          background: rgba(20, 55, 72, 0.35);
          text-decoration: none;
          transition: border-color 0.18s ease,
            background 0.18s ease;
        }

        .recent-item:hover {
          border-color: var(--cyan, #35d5e9);
          background: rgba(53, 213, 233, 0.07);
        }

        .recent-product-icon {
          width: 28px;
          height: 28px;
          flex: 0 0 28px;
          display: grid;
          place-items: center;
          border-radius: 7px;
          color: var(--cyan, #35d5e9);
          background: rgba(53, 213, 233, 0.1);
        }

        .recent-product-info {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .recent-product-name {
          overflow: hidden;
          color: var(--text, #e8f5ff);
          font-size: 11px;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .recent-product-type {
          overflow: hidden;
          color: var(--muted, #8faabd);
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .recent-open-icon {
          flex: 0 0 18px;
          display: grid;
          place-items: center;
          color: var(--cyan, #35d5e9);
        }

        .recent-empty {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0;
          padding: 10px;
          border: 1px dashed var(--line, #31536e);
          border-radius: 8px;
          color: var(--muted, #9fb5c9);
          font-size: 10px;
        }

        @media (prefers-reduced-motion: reduce) {
          .recent-item {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
