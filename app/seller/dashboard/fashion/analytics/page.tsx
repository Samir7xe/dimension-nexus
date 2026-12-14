"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Analytics = {
  totalProducts: number;
  publishedProducts: number;
  pendingProducts: number;
  draftProducts: number;
  archivedProducts: number;
  totalViews: number;
  totalLikes: number;
  totalShopClicks: number;
};

type RecentProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  publishStatus: string;
  isVisible: boolean;
  createdAt: string;
  views: number;
  likes: number;
  shopClicks: number;
};

type AnalyticsResponse = {
  success: boolean;
  message?: string;
  analytics?: Analytics;
  recentProducts?: RecentProduct[];
  generatedAt?: string;
};

const emptyAnalytics: Analytics = {
  totalProducts: 0,
  publishedProducts: 0,
  pendingProducts: 0,
  draftProducts: 0,
  archivedProducts: 0,
  totalViews: 0,
  totalLikes: 0,
  totalShopClicks: 0,
};

function number(value: number) {
  return new Intl.NumberFormat("en-IN").format(value || 0);
}

function statusLabel(product: RecentProduct) {
  if (product.status === "PENDING") return "Pending Approval";
  if (product.publishStatus === "archived") return "Archived";
  if (product.isVisible && product.publishStatus === "published") {
    return "Published";
  }
  return "Draft";
}

export default function FashionAnalyticsPage() {
  const router = useRouter();

  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);
  const [products, setProducts] = useState<RecentProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [generatedAt, setGeneratedAt] = useState("");

  const loadAnalytics = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await fetch("/api/seller/fashion-analytics", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
        },
      });

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          "Fashion Analytics is available to approved and active sellers."
        );
      }

      const result = (await response.json()) as AnalyticsResponse;

      if (!response.ok || !result.success || !result.analytics) {
        throw new Error(
          result.message || "Could not load Fashion Analytics."
        );
      }

      setAnalytics(result.analytics);
      setProducts(
        Array.isArray(result.recentProducts)
          ? result.recentProducts
          : []
      );
      setGeneratedAt(result.generatedAt || new Date().toISOString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load analytics. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <main className="analytics-page">
      <header className="topbar">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>
        <Link href="/seller/dashboard/fashion" className="back">
          ← Fashion Products
        </Link>
      </header>

      <section className="hero">
        <span className="eyebrow">SELLER CENTER / FASHION MARKETPLACE</span>
        <h1>
          Fashion <span>Analytics</span>
        </h1>
        <p>
          Track your Fashion product performance, audience activity
          and shop visits.
        </p>
      </section>

      <section className="toolbar">
        <div>
          <span className="eyebrow">YOUR PERFORMANCE</span>
          <h2>Overview</h2>
          {generatedAt && (
            <small>
              Last updated: {new Date(generatedAt).toLocaleString()}
            </small>
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(true)}
          disabled={loading || refreshing}
        >
          {refreshing ? "Refreshing..." : "↻ Refresh"}
        </button>
      </section>

      {error && (
        <div className="notice error" role="alert">
          {error}
          <button type="button" onClick={() => void loadAnalytics(true)}>
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <div className="loading">Loading your Fashion Analytics...</div>
      ) : (
        <>
          <section className="stats-grid">
            <article className="stat-card">
              <span>Total Products</span>
              <strong>{number(analytics.totalProducts)}</strong>
              <small>Your Fashion submissions</small>
            </article>

            <article className="stat-card">
              <span>Published Products</span>
              <strong>{number(analytics.publishedProducts)}</strong>
              <small>Publicly visible products</small>
            </article>

            <article className="stat-card">
              <span>Pending Approval</span>
              <strong>{number(analytics.pendingProducts)}</strong>
              <small>Waiting for Admin review</small>
            </article>

            <article className="stat-card">
              <span>Draft Products</span>
              <strong>{number(analytics.draftProducts)}</strong>
              <small>Not publicly published</small>
            </article>

            <article className="stat-card highlight">
              <span>Total Product Views</span>
              <strong>{number(analytics.totalViews)}</strong>
              <small>Recorded product views</small>
            </article>

            <article className="stat-card">
              <span>Total Likes</span>
              <strong>{number(analytics.totalLikes)}</strong>
              <small>Fashion product likes</small>
            </article>

            <article className="stat-card highlight">
              <span>Go to Shop Clicks</span>
              <strong>{number(analytics.totalShopClicks)}</strong>
              <small>Recorded shop visits</small>
            </article>

            <article className="stat-card">
              <span>Archived Products</span>
              <strong>{number(analytics.archivedProducts)}</strong>
              <small>Archived submissions</small>
            </article>
          </section>

          <section className="products-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">PRODUCT PERFORMANCE</span>
                <h2>Recent Fashion Products</h2>
              </div>
              <span className="count">{products.length} / 10</span>
            </div>

            {products.length === 0 ? (
              <div className="empty">
                <strong>No Fashion Products Found</strong>
                <p>
                  Your product performance will appear here after
                  you submit Fashion products.
                </p>
              </div>
            ) : (
              <div className="product-list">
                {products.map((product) => (
                  <article className="product-card" key={product.id}>
                    <div className="product-heading">
                      <div>
                        <strong>{product.name}</strong>
                        <small>/{product.slug}</small>
                      </div>
                      <span
                        className={`status ${
                          statusLabel(product) === "Published"
                            ? "published"
                            : statusLabel(product) === "Pending Approval"
                              ? "pending"
                              : ""
                        }`}
                      >
                        {statusLabel(product)}
                      </span>
                    </div>

                    <div className="product-stats">
                      <div>
                        <strong>{number(product.views)}</strong>
                        <span>Views</span>
                      </div>
                      <div>
                        <strong>{number(product.likes)}</strong>
                        <span>Likes</span>
                      </div>
                      <div>
                        <strong>{number(product.shopClicks)}</strong>
                        <span>Shop Clicks</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <footer>
        <Link href="/seller/dashboard">Seller Dashboard</Link>
        <Link href="/seller/dashboard/fashion">Fashion Products</Link>
      </footer>

      <style jsx>{`
        .analytics-page {
          min-height: 100vh;
          padding: 18px 16px 50px;
          background: #07141d;
          color: #e8f8fa;
          font-family: Arial, sans-serif;
        }
        .topbar {
          max-width: 1050px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .brand {
          color: #eafcff;
          font-weight: 950;
          font-size: 15px;
          text-decoration: none;
          letter-spacing: 1px;
        }
        .brand span,
        .hero h1 span {
          color: #50dce5;
        }
        .back {
          color: #72e8ed;
          text-decoration: none;
          font-size: 12px;
          font-weight: 800;
        }
        .hero {
          max-width: 1050px;
          margin: 28px auto 22px;
          padding: 26px;
          border: 1px solid #1d4654;
          border-radius: 18px;
          background: linear-gradient(135deg, #102c3b, #0a1b28);
        }
        .eyebrow {
          color: #55dce5;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.6px;
        }
        .hero h1 {
          margin: 12px 0 8px;
          font-size: clamp(29px, 6vw, 43px);
          letter-spacing: -1.5px;
        }
        .hero p {
          max-width: 600px;
          color: #a8c4cc;
          font-size: 13px;
          line-height: 1.8;
        }
        .toolbar,
        .section-heading {
          max-width: 1050px;
          margin: 20px auto 13px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .toolbar h2,
        .section-heading h2 {
          margin: 5px 0;
          font-size: 19px;
        }
        .toolbar small {
          color: #819da6;
          font-size: 10px;
        }
        button {
          border: 1px solid #267b88;
          border-radius: 10px;
          padding: 10px 14px;
          background: #123c49;
          color: #b9faff;
          font-weight: 850;
          cursor: pointer;
        }
        button:disabled {
          opacity: .55;
          cursor: wait;
        }
        .stats-grid {
          max-width: 1050px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .stat-card {
          min-width: 0;
          padding: 17px;
          border: 1px solid #1c3b49;
          border-radius: 14px;
          background: #0c202c;
        }
        .stat-card.highlight {
          border-color: #287985;
          background: #10303b;
        }
        .stat-card span {
          display: block;
          color: #a7c4cc;
          font-size: 11px;
          font-weight: 750;
        }
        .stat-card strong {
          display: block;
          margin: 12px 0 6px;
          color: #f0feff;
          font-size: 29px;
          overflow-wrap: anywhere;
        }
        .stat-card small {
          color: #7798a3;
          font-size: 10px;
        }
        .products-panel {
          max-width: 1050px;
          margin: 22px auto 0;
          padding: 20px;
          border: 1px solid #1c3b49;
          border-radius: 16px;
          background: #0b1e29;
        }
        .count {
          color: #8cb4bd;
          font-size: 11px;
        }
        .product-list {
          display: grid;
          gap: 11px;
        }
        .product-card {
          padding: 15px;
          border: 1px solid #20404c;
          border-radius: 12px;
          background: #0e2632;
        }
        .product-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }
        .product-heading strong {
          display: block;
          font-size: 13px;
          overflow-wrap: anywhere;
        }
        .product-heading small {
          display: block;
          margin-top: 5px;
          color: #819da6;
          font-size: 10px;
        }
        .status {
          flex-shrink: 0;
          padding: 6px 8px;
          border-radius: 7px;
          background: #263640;
          color: #c1d5db;
          font-size: 9px;
          font-weight: 850;
        }
        .status.published {
          background: #123e35;
          color: #9cebd2;
        }
        .status.pending {
          background: #49391d;
          color: #ffe0a0;
        }
        .product-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-top: 15px;
          padding-top: 12px;
          border-top: 1px solid #1c3b49;
        }
        .product-stats strong {
          display: block;
          font-size: 17px;
        }
        .product-stats span {
          display: block;
          margin-top: 4px;
          color: #8eabb4;
          font-size: 9px;
        }
        .empty,
        .loading {
          padding: 28px 12px;
          color: #a7c4cc;
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }
        .empty strong {
          color: #e5fbff;
        }
        .notice {
          max-width: 1050px;
          margin: 12px auto;
          padding: 13px;
          border-radius: 10px;
          font-size: 12px;
        }
        .error {
          border: 1px solid #8d4551;
          background: #421e28;
          color: #ffc0c9;
        }
        .error button {
          display: block;
          margin-top: 10px;
        }
        footer {
          max-width: 1050px;
          margin: 24px auto 0;
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
        }
        footer a {
          color: #61dce5;
          font-size: 11px;
          text-decoration: none;
        }
        @media (max-width: 760px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .hero {
            padding: 20px;
          }
          .products-panel {
            padding: 14px;
          }
        }
        @media (max-width: 360px) {
          .analytics-page {
            padding-inline: 10px;
          }
          .stats-grid {
            gap: 8px;
          }
          .stat-card {
            padding: 12px;
          }
          .stat-card strong {
            font-size: 24px;
          }
        }
      `}</style>
    </main>
  );
    }
                          
