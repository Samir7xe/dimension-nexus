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

  const visibleProducts = products.slice(0, Math.max(1, limit));

  if (visibleProducts.length === 0) {
    return (
      <section className="recent-section">
        <h2>{title}</h2>
        <p className="empty">
          Products you view will appear here.
        </p>

        <style jsx>{`
          .recent-section {
            margin: 24px 0;
            color: #e8f5ff;
          }
          h2 {
            margin-bottom: 12px;
            font-size: 20px;
          }
          .empty {
            padding: 20px;
            border: 1px dashed #31536e;
            border-radius: 12px;
            color: #9fb5c9;
            background: #0b2035;
          }
        `}</style>
      </section>
    );
  }

  return (
    <section className="recent-section">
      <div className="section-heading">
        <h2>{title}</h2>
        <span>{products.length} saved locally</span>
      </div>

      <div className="recent-grid">
        {visibleProducts.map((product) => (
          <Link
            href={`/products/${encodeURIComponent(product.slug)}`}
            className="recent-card"
            key={product.id}
          >
            <span className="product-type">
              {(product.type || "PRODUCT").replaceAll("_", " ")}
            </span>
            <h3>{product.name}</h3>
            {product.shortDescription && (
              <p>{product.shortDescription}</p>
            )}
            <span className="open-link">View Product →</span>
          </Link>
        ))}
      </div>

      <style jsx>{`
        .recent-section {
          margin: 28px 0;
          color: #e8f5ff;
        }
        .section-heading {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 14px;
        }
        h2 {
          margin: 0;
          font-size: 21px;
        }
        .section-heading span {
          color: #8faabd;
          font-size: 11px;
        }
        .recent-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .recent-card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          padding: 16px;
          border: 1px solid #294b62;
          border-radius: 12px;
          color: inherit;
          background: linear-gradient(145deg, #123149, #091b2c);
          text-decoration: none;
        }
        .recent-card:hover {
          border-color: #35d5e9;
        }
        .product-type {
          color: #35d5e9;
          font-size: 10px;
          font-weight: 800;
        }
        h3 {
          margin: 10px 0;
          overflow-wrap: anywhere;
          font-size: 16px;
        }
        .recent-card p {
          display: -webkit-box;
          overflow: hidden;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          color: #9fb5c9;
          font-size: 12px;
          line-height: 1.6;
        }
        .open-link {
          margin-top: auto;
          padding-top: 10px;
          color: #35d5e9;
          font-size: 12px;
          font-weight: 800;
        }
        @media (max-width: 700px) {
          .recent-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 420px) {
          .recent-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </section>
  );
          }
