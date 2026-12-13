
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  pricingModel?: string | null;
  logo?: {
    fileUrl?: string;
    altText?: string | null;
  } | null;
  category?: {
    name: string;
    slug: string;
  } | null;
  tags?: {
    id: string;
    name: string;
    slug: string;
  }[];
};

type Category = {
  id?: string;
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
  { value: "popular", label: "Most Popular" },
  { value: "name", label: "Name A–Z" },
];

export default function ProductDiscovery({
  initialProducts = [],
  categories: initialCategories = [],
}: {
  initialProducts?: Product[];
  categories?: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(initialProducts.length);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const requestRef = useRef(0);

  const availableProducts = useMemo(() => {
    return products.filter((item) => {
      if (type && item.type !== type) return false;
      if (category && item.category?.slug !== category) return false;
      return true;
    });
  }, [products, type, category]);

  const displayedProducts = availableProducts.filter(
    (item) => !productSlug || item.slug === productSlug
  );

  const loadProducts = useCallback(
    async (nextPage = 1, append = false) => {
      const requestId = ++requestRef.current;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (search.trim()) params.set("q", search.trim());
        if (type) params.set("type", type);
        if (category) params.set("category", category);
        if (sort !== "default") params.set("sort", sort);

        params.set("page", String(nextPage));
        params.set("limit", "24");

        const response = await fetch(
          `/api/products?${params.toString()}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Products could not be loaded."
          );
        }

        if (requestId !== requestRef.current) return;

        setProducts((current) =>
          append
            ? [...current, ...(data.products || [])]
            : data.products || []
        );

        const categoryFacets =
          data.facets?.categoriesByType?.[type || "all"] ||
          data.facets?.categories ||
          [];

        setCategories(categoryFacets);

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
    [search, type, category, sort]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(1, false);
    }, search ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [loadProducts, search]);

  useEffect(() => {
    setProductSlug("");
  }, [type, category]);

  function clearFilters() {
    setSearch("");
    setType("");
    setCategory("");
    setProductSlug("");
    setSort("default");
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
          padding: 18px;
          margin-bottom: 24px;
        }

        .pd-search {
          width: 100%;
          padding: 14px 16px;
          background: #080f1d;
          color: #f8fafc;
          border: 1px solid #334155;
          border-radius: 12px;
          outline: none;
          font-size: 14px;
          margin-bottom: 14px;
        }

        .pd-filter-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .pd-select {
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

        .pd-select:focus,
        .pd-search:focus {
          border-color: #22d3ee;
        }

        .pd-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 14px;
        }

        .pd-clear {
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
          margin-bottom: 16px;
          color: #94a3b8;
          font-size: 13px;
        }

        .pd-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .pd-card {
          min-width: 0;
          background: #111c2e;
          border: 1px solid #26364c;
          border-radius: 16px;
          padding: 18px;
          transition: border-color .2s ease, transform .2s ease;
        }

        .pd-card:hover {
          border-color: #22d3ee;
          transform: translateY(-2px);
        }

        .pd-card-top {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .pd-logo {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          border-radius: 13px;
          background: #1e293b;
          display: grid;
          place-items: center;
          color: #22d3ee;
          font-size: 20px;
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
          margin: 0 0 5px;
          color: #f8fafc;
          font-size: 16px;
          overflow-wrap: anywhere;
        }

        .pd-category {
          color: #22d3ee;
          font-size: 11px;
        }

        .pd-description {
          min-height: 44px;
          color: #94a3b8;
          font-size: 13px;
          line-height: 1.65;
          overflow-wrap: anywhere;
        }

        .pd-badges,
        .pd-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin: 12px 0;
        }

        .pd-badge,
        .pd-tag {
          border-radius: 20px;
          padding: 5px 8px;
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
          padding: 45px 18px;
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
          margin: 26px auto 0;
          padding: 12px 22px;
          border: 1px solid #22d3ee;
          border-radius: 10px;
          background: transparent;
          color: #22d3ee;
          cursor: pointer;
          font-weight: 700;
        }

        .pd-load-more:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .pd-error {
          color: #fca5a5;
          text-align: center;
          padding: 16px;
        }

        @media (max-width: 900px) {
          .pd-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 620px) {
          .pd-filter-grid {
            grid-template-columns: 1fr;
          }

          .pd-grid {
            grid-template-columns: 1fr;
          }

          .pd-filters {
            padding: 13px;
          }
        }
      `}</style>

      <div className="pd-filters">
        <input
          className="pd-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products, tools or developers..."
          aria-label="Search products"
        />

        <div className="pd-filter-grid">
          <select
            className="pd-select"
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setCategory("");
              setProductSlug("");
            }}
            aria-label="Select product type"
          >
            {PRODUCT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            className="pd-select"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Select category"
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
            value={productSlug}
            onChange={(event) => setProductSlug(event.target.value)}
            aria-label="Select product"
          >
            <option value="">All Products</option>
            {availableProducts.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pd-toolbar">
          <select
            className="pd-select"
            style={{ maxWidth: "220px" }}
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

      {!loading && displayedProducts.length === 0 ? (
        <div className="pd-empty">
          <h3>No Products Found</h3>
          <p>Try changing your search or filters.</p>
          <button className="pd-clear" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="pd-grid">
          {displayedProducts.map((product) => (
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

      {hasMore && !productSlug && (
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
