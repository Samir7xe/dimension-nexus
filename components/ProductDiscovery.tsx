"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  type: string;
  isFeatured?: boolean;
  isVerified?: boolean;
  platforms?: string[];
  pricingModel?: string | null;
  logo?: {
    fileUrl?: string;
    altText?: string | null;
  } | null;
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
  tags?: {
    id: string;
    name: string;
    slug: string;
  }[];
};

type Category = {
  name: string;
  slug: string;
};

const PRODUCT_TYPES = [
  { value: "", label: "All Types" },
  { value: "ANDROID_APK", label: "Android APK" },
  { value: "PLAY_STORE_APP", label: "Play Store App" },
  { value: "WEBSITE", label: "Website" },
  { value: "WEB_APP", label: "Web App" },
  { value: "ONLINE_TOOL", label: "Online Tool" },
  { value: "DIGITAL_PRODUCT", label: "Digital Product" },
];

const SORT_OPTIONS = [
  { value: "default", label: "Recommended" },
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "trending", label: "Trending" },
  { value: "popular", label: "Most Popular" },
  { value: "name", label: "Name A–Z" },
];

export default function ProductDiscovery({
  initialProducts = [],
  categories = [],
}: {
  initialProducts?: Product[];
  categories?: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [platform, setPlatform] = useState("");
  const [pricing, setPricing] = useState("");
  const [sort, setSort] = useState("default");
  const [verified, setVerified] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(initialProducts.length);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const requestRef = useRef(0);

  const loadProducts = useCallback(
    async (nextPage = 1, append = false) => {
      const requestId = ++requestRef.current;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (search.trim()) params.set("q", search.trim());
        if (category) params.set("category", category);
        if (type) params.set("type", type);
        if (platform.trim()) params.set("platform", platform.trim());
        if (pricing) params.set("pricing", pricing);
        if (sort !== "default") params.set("sort", sort);
        if (verified) params.set("verified", "true");
        if (featured) params.set("featured", "true");

        params.set("page", String(nextPage));
        params.set("limit", "24");

        const response = await fetch(
          `/api/products?${params.toString()}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Products could not be loaded.");
        }

        if (requestId !== requestRef.current) return;

        setProducts((current) =>
          append
            ? [...current, ...(data.products || [])]
            : data.products || []
        );

        setTotal(data.total || 0);
        setPage(data.page || nextPage);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if (requestId !== requestRef.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [search, category, type, platform, pricing, sort, verified, featured]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(1, false);
    }, search ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [
    search,
    category,
    type,
    platform,
    pricing,
    sort,
    verified,
    featured,
    loadProducts,
  ]);

  function clearFilters() {
    setSearch("");
    setCategory("");
    setType("");
    setPlatform("");
    setPricing("");
    setSort("default");
    setVerified(false);
    setFeatured(false);
  }

  function getSummary(product: Product) {
    const value =
      product.shortDescription ||
      product.description ||
      "Explore this product and discover its features.";

    return value.length > 150
      ? `${value.slice(0, 150)}…`
      : value;
  }

  return (
    <section className="pd-root">
      <style>{`
        .pd-root {
          width: 100%;
          color: #e2e8f0;
        }

        .pd-filters {
          background: #111c2e;
          border: 1px solid #26364c;
          border-radius: 18px;
          padding: 20px;
          margin-bottom: 28px;
        }

        .pd-search {
          width: 100%;
          padding: 15px 17px;
          background: #080f1d;
          color: #f8fafc;
          border: 1px solid #334155;
          border-radius: 12px;
          outline: none;
          font-size: 15px;
          margin-bottom: 16px;
        }

        .pd-search:focus,
        .pd-select:focus,
        .pd-platform:focus {
          border-color: #22d3ee;
        }

        .pd-filter-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .pd-select,
        .pd-platform {
          width: 100%;
          min-width: 0;
          padding: 12px;
          background: #080f1d;
          color: #e2e8f0;
          border: 1px solid #334155;
          border-radius: 10px;
          outline: none;
          font-size: 13px;
        }

        .pd-toggles {
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
          margin-top: 17px;
          align-items: center;
        }

        .pd-check {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #cbd5e1;
          font-size: 13px;
          cursor: pointer;
        }

        .pd-check input {
          accent-color: #06b6d4;
          width: 16px;
          height: 16px;
        }

        .pd-clear {
          margin-left: auto;
          border: 0;
          background: transparent;
          color: #22d3ee;
          cursor: pointer;
          font-size: 13px;
          font-weight: 700;
        }

        .pd-results {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
          color: #94a3b8;
          font-size: 13px;
        }

        .pd-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }

        .pd-card {
          min-width: 0;
          background: #111c2e;
          border: 1px solid #26364c;
          border-radius: 17px;
          padding: 21px;
          transition: .2s ease;
        }

        .pd-card:hover {
          border-color: #22d3ee;
          transform: translateY(-3px);
        }

        .pd-card-top {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-bottom: 16px;
        }

        .pd-logo {
          width: 52px;
          height: 52px;
          flex-shrink: 0;
          border-radius: 14px;
          background: #1e293b;
          display: grid;
          place-items: center;
          color: #22d3ee;
          font-size: 21px;
          overflow: hidden;
        }

        .pd-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .pd-heading {
          min-width: 0;
        }

        .pd-heading h3 {
          margin: 0 0 6px;
          color: #f8fafc;
          font-size: 17px;
          overflow-wrap: anywhere;
        }

        .pd-category {
          color: #22d3ee;
          font-size: 11px;
        }

        .pd-description {
          min-height: 48px;
          color: #94a3b8;
          font-size: 13px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .pd-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin: 13px 0;
        }

        .pd-badge {
          border-radius: 20px;
          padding: 5px 9px;
          font-size: 10px;
          background: #1e293b;
          color: #cbd5e1;
        }

        .pd-verified {
          background: #123b35;
          color: #5eead4;
        }

        .pd-featured {
          background: #3b2c16;
          color: #fcd34d;
        }

        .pd-rating {
          color: #fbbf24;
          font-size: 12px;
          margin: 12px 0;
        }

        .pd-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin: 10px 0 16px;
        }

        .pd-tag {
          color: #94a3b8;
          font-size: 10px;
          background: #1e293b;
          padding: 4px 7px;
          border-radius: 6px;
        }

        .pd-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 11px 15px;
          border-radius: 9px;
          background: #0891b2;
          color: white;
          text-decoration: none;
          font-size: 12px;
          font-weight: 700;
        }

        .pd-button:hover {
          background: #06b6d4;
        }

        .pd-empty {
          padding: 55px 20px;
          text-align: center;
          border: 1px dashed #334155;
          border-radius: 16px;
          color: #94a3b8;
        }

        .pd-empty h3 {
          color: #f8fafc;
        }

        .pd-load-more {
          display: block;
          margin: 28px auto 0;
          padding: 12px 24px;
          border: 1px solid #22d3ee;
          border-radius: 10px;
          background: transparent;
          color: #22d3ee;
          cursor: pointer;
          font-weight: 700;
        }

        .pd-error {
          color: #fca5a5;
          text-align: center;
          padding: 18px;
        }

        @media(max-width: 900px) {
          .pd-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media(max-width: 620px) {
          .pd-filter-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pd-grid {
            grid-template-columns: 1fr;
          }

          .pd-filters {
            padding: 14px;
          }

          .pd-toggles {
            gap: 13px;
          }

          .pd-clear {
            margin-left: 0;
          }
        }
      `}</style>

      <div className="pd-filters">
        <input
          className="pd-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products, tools, developers or tags..."
          aria-label="Search products"
        />

        <div className="pd-filter-grid">
          <select
            className="pd-select"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Category"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            className="pd-select"
            value={type}
            onChange={(event) => setType(event.target.value)}
            aria-label="Product type"
          >
            {PRODUCT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <input
            className="pd-platform"
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
            placeholder="Platform (e.g. Android)"
            aria-label="Platform"
          />

          <select
            className="pd-select"
            value={pricing}
            onChange={(event) => setPricing(event.target.value)}
            aria-label="Pricing"
          >
            <option value="">All Pricing</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>

          <select
            className="pd-select"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort products"
          >
            {SORT_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pd-toggles">
          <label className="pd-check">
            <input
              type="checkbox"
              checked={featured}
              onChange={(event) => setFeatured(event.target.checked)}
            />
            Featured only
          </label>

          <label className="pd-check">
            <input
              type="checkbox"
              checked={verified}
              onChange={(event) => setVerified(event.target.checked)}
            />
            Verified only
          </label>

          <button className="pd-clear" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      <div className="pd-results">
        <span>{total} products found</span>
        {loading && <span>Loading...</span>}
      </div>

      {error && <p className="pd-error">{error}</p>}

      {!loading && products.length === 0 ? (
        <div className="pd-empty">
          <h3>No Products Found</h3>
          <p>Try changing your search or filters.</p>
          <button className="pd-clear" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="pd-grid">
          {products.map((product) => (
            <article className="pd-card" key={product.id}>
              <div className="pd-card-top">
                <div className="pd-logo">
                  {product.logo?.fileUrl ? (
                    <img
                      src={product.logo.fileUrl}
                      alt={product.logo.altText || product.name}
                      loading="lazy"
                    />
                  ) : (
                    "✦"
                  )}
                </div>

                <div className="pd-heading">
                  <h3>{product.name}</h3>
                  <div className="pd-category">
                    {product.category?.name ||
                      product.type.replace(/_/g, " ")}
                  </div>
                </div>
              </div>

              <p className="pd-description">
                {getSummary(product)}
              </p>

              <div className="pd-badges">
                {product.isVerified && (
                  <span className="pd-badge pd-verified">
                    ✓ Verified
                  </span>
                )}

                {product.isFeatured && (
                  <span className="pd-badge pd-featured">
                    ★ Featured
                  </span>
                )}

                {product.pricingModel && (
                  <span className="pd-badge">
                    {product.pricingModel}
                  </span>
                )}
              </div>

              {product.rating && product.rating.count > 0 && (
                <div className="pd-rating">
                  ★ {product.rating.average} / 5
                  <span style={{ color: "#94a3b8" }}>
                    {" "}({product.rating.count} reviews)
                  </span>
                </div>
              )}

              {product.tags && product.tags.length > 0 && (
                <div className="pd-tags">
                  {product.tags.slice(0, 4).map((tag) => (
                    <span className="pd-tag" key={tag.id}>
                      #{tag.name}
                    </span>
                  ))}
                </div>
              )}

              <Link
                className="pd-button"
                href={`/products/${product.slug}`}
              >
                Explore Product →
              </Link>
            </article>
          ))}
        </div>
      )}

      {hasMore && (
        <button
          className="pd-load-more"
          disabled={loading}
          onClick={() => loadProducts(page + 1, true)}
        >
          {loading ? "Loading..." : "Load More Products"}
        </button>
      )}
    </section>
  );
      }
                
