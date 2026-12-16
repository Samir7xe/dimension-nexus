
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import FashionEntryCard from "@/components/FashionEntryCard";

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
  sellingPrice?: string | number | null;
  originalPrice?: string | number | null;
  currency?: string | null;
  discountPercent?: number | null;
  logo?: {
    fileUrl?: string;
    altText?: string | null;
  } | null;
  category?: {
    name: string;
    slug: string;
  } | null;
  subcategory?: {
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

type Subcategory = {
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
  { value: "default", label: "Trending / Recommended" },
  { value: "newest", label: "Newest First" },
  { value: "popular", label: "Most Popular" },
  { value: "name", label: "Name A–Z" },
];

function formatPrice(
  price: string | number | null | undefined,
  currency: string | null | undefined
): string {
  if (price === null || price === undefined || price === "") {
    return "";
  }

  const amount = Number(price);

  if (!Number.isFinite(amount) || amount < 0) {
    return "";
  }

  const currencyCode = (currency || "INR").toUpperCase();

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

function getDiscount(
  product: Product
): number | null {
  const selling = Number(product.sellingPrice);
  const original = Number(product.originalPrice);

  if (
    product.sellingPrice === null ||
    product.sellingPrice === undefined ||
    product.originalPrice === null ||
    product.originalPrice === undefined ||
    product.sellingPrice === "" ||
    product.originalPrice === "" ||
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    selling < 0 ||
    original <= selling ||
    original <= 0
  ) {
    return null;
  }

  const apiDiscount = Number(product.discountPercent);

  if (
    Number.isFinite(apiDiscount) &&
    apiDiscount > 0 &&
    apiDiscount <= 100
  ) {
    return apiDiscount;
  }

  return Math.round(((original - selling) / original) * 100);
}

export default function ProductDiscovery({
  initialProducts = [],
  categories: initialCategories = [],
}: {
  initialProducts?: Product[];
  categories?: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] =
    useState<Category[]>(initialCategories);
  const [subcategories, setSubcategories] =
    useState<Subcategory[]>([]);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [sort, setSort] = useState("default");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(initialProducts.length);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const requestRef = useRef(0);

  const hasActiveFilters = Boolean(
    search.trim() || type || category || subcategory
  );

  const availableProducts = useMemo(() => {
    return products.filter((item) => {
      if (type && item.type !== type) return false;

      if (category && item.category?.slug !== category) {
        return false;
      }

      if (subcategory && item.subcategory?.slug !== subcategory) {
        return false;
      }

      return true;
    });
  }, [products, type, category, subcategory]);

  const loadProducts = useCallback(
    async (nextPage = 1, append = false) => {
      const requestId = ++requestRef.current;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (search.trim()) {
          params.set("q", search.trim());
        }

        if (type) params.set("type", type);
        if (category) params.set("category", category);
        if (subcategory) {
          params.set("subcategory", subcategory);
        }

        if (sort !== "default") {
          params.set("sort", sort);
        }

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
        setSubcategories(data.facets?.subcategories || []);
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
    [search, type, category, subcategory, sort]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(1, false);
    }, search ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [loadProducts, search]);

  function handleTypeChange(value: string) {
    setType(value);
    setCategory("");
    setSubcategory("");
  }

  function handleCategoryChange(value: string) {
    setCategory(value);
    setSubcategory("");
  }

  function clearFilters() {
    setSearch("");
    setType("");
    setCategory("");
    setSubcategory("");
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
          color: var(--text);
        }

        .pd-search-wrap {
          margin-bottom: 12px;
        }

        .pd-search {
          width: 100%;
          min-height: 46px;
          padding: 0 16px;
          background: var(--panel);
          color: var(--text);
          border: 1px solid var(--line);
          border-radius: 14px;
          outline: none;
          font-size: 13px;
        }

        .pd-search::placeholder {
          color: var(--muted);
        }

        .pd-search:focus {
          border-color: var(--cyan);
        }

        .pd-filter-bar {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          width: 100%;
          min-width: 0;
          overflow: hidden;
          margin-bottom: 20px;
          border: 1px solid var(--line);
          border-radius: 15px;
          background: rgba(10, 38, 49, .88);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }

        .pd-filter-cell {
          position: relative;
          min-width: 0;
        }

        .pd-filter-cell + .pd-filter-cell {
          border-left: 1px solid var(--line);
        }

        .pd-filter-label {
          display: block;
          padding: 9px 12px 0;
          color: var(--muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .1em;
          text-transform: uppercase;
        }

        .pd-select {
          display: block;
          width: 100%;
          min-width: 0;
          height: 39px;
          padding: 0 27px 0 12px;
          border: 0;
          outline: none;
          appearance: none;
          background: transparent;
          color: var(--text);
          font-size: 11px;
          font-weight: 700;
          text-overflow: ellipsis;
          cursor: pointer;
        }

        .pd-select:focus-visible {
          box-shadow: inset 0 0 0 1px var(--cyan);
        }

        .pd-select:disabled {
          opacity: .42;
          cursor: not-allowed;
        }

        .pd-filter-cell::after {
          content: "⌄";
          position: absolute;
          right: 11px;
          bottom: 10px;
          color: var(--cyan);
          font-size: 13px;
          pointer-events: none;
        }

        .pd-select option {
          color: #eaf8f8;
          background: #071d27;
        }

        .pd-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin: 0 0 18px;
        }

        .pd-sort {
          max-width: 220px;
          min-height: 36px;
          padding: 0 11px;
          border: 1px solid var(--line);
          border-radius: 10px;
          background: var(--panel);
          color: var(--text);
          font-size: 11px;
          outline: none;
        }

        .pd-clear {
          padding: 8px 0;
          border: 0;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .pd-results {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 15px;
          color: var(--muted);
          font-size: 11px;
        }

        .pd-results strong {
          color: var(--text);
        }

        .pd-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
        }

        .pd-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 15px;
          border: 1px solid var(--line);
          border-radius: 17px;
          background: linear-gradient(
            145deg,
            rgba(12, 43, 54, .96),
            rgba(7, 27, 37, .96)
          );
          transition: border-color .2s ease, transform .2s ease;
        }

        .pd-card:hover {
          border-color: rgba(56, 223, 245, .5);
          transform: translateY(-2px);
        }

        .pd-card-top {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
          margin-bottom: 11px;
        }

        .pd-logo {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--bg-soft);
          color: var(--cyan);
          font-size: 20px;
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
          overflow-wrap: anywhere;
          margin: 0 0 5px;
          color: var(--text);
          font-size: 14px;
          font-weight: 800;
        }

        .pd-category {
          overflow: hidden;
          color: var(--cyan);
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pd-description {
          min-height: 43px;
          margin: 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.65;
          overflow-wrap: anywhere;
        }

        .pd-pricing {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 12px;
          min-width: 0;
        }

        .pd-selling-price {
          color: var(--cyan);
          font-size: 14px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .pd-original-price {
          color: var(--muted);
          font-size: 10px;
          text-decoration: line-through;
          overflow-wrap: anywhere;
        }

        .pd-discount {
          padding: 4px 7px;
          border: 1px solid rgba(76,227,160,.22);
          border-radius: 20px;
          background: rgba(76,227,160,.09);
          color: var(--green);
          font-size: 9px;
          font-weight: 800;
        }

        .pd-badges,
        .pd-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin: 11px 0;
        }

        .pd-badge,
        .pd-tag {
          padding: 5px 8px;
          border: 1px solid var(--line);
          border-radius: 20px;
          background: rgba(255,255,255,.04);
          color: #c5dadd;
          font-size: 9px;
        }

        .pd-verified {
          border-color: rgba(76,227,160,.2);
          background: rgba(76,227,160,.09);
          color: var(--green);
        }

        .pd-featured {
          border-color: rgba(255,205,90,.2);
          background: rgba(255,205,90,.08);
          color: #f5d58b;
        }

        .pd-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 36px;
          margin-top: auto;
          padding: 0 13px;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 10px;
          background: rgba(56,223,245,.1);
          color: var(--cyan);
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
        }

        .pd-button:hover {
          background: rgba(56,223,245,.18);
        }

        .pd-empty {
          padding: 42px 18px;
          border: 1px dashed var(--line);
          border-radius: 16px;
          color: var(--muted);
          text-align: center;
        }

        .pd-empty h3 {
          margin: 0 0 8px;
          color: var(--text);
          font-size: 16px;
        }

        .pd-empty p {
          font-size: 12px;
        }

        .pd-load-more {
          display: block;
          min-height: 40px;
          margin: 24px auto 0;
          padding: 0 20px;
          border: 1px solid var(--cyan);
          border-radius: 11px;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .pd-load-more:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .pd-error {
          padding: 14px;
          color: #ffaaaa;
          text-align: center;
          font-size: 12px;
        }

        @media (max-width: 900px) {
          .pd-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .pd-filter-bar {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            border-radius: 12px;
          }

          .pd-filter-label {
            padding: 8px 7px 0;
            font-size: 8px;
          }

          .pd-select {
            height: 37px;
            padding: 0 19px 0 7px;
            font-size: 9px;
          }

          .pd-filter-cell::after {
            right: 6px;
            bottom: 10px;
            font-size: 11px;
          }

          .pd-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .pd-card {
            padding: 11px;
            border-radius: 14px;
          }

          .pd-card-top {
            gap: 8px;
          }

          .pd-logo {
            width: 39px;
            height: 39px;
            border-radius: 11px;
          }

          .pd-heading h3 {
            font-size: 12px;
          }

          .pd-description {
            font-size: 10px;
          }

          .pd-selling-price {
            font-size: 12px;
          }

          .pd-original-price {
            font-size: 9px;
          }

          .pd-button {
            min-height: 33px;
            font-size: 9px;
          }
        }

        @media (max-width: 350px) {
          .pd-filter-label {
            font-size: 7px;
          }

          .pd-select {
            font-size: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pd-card {
            transition: none;
          }
        }
      `}</style>

      <div className="pd-search-wrap">
        <input
          className="pd-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products, tools or developers..."
          aria-label="Search products"
        />
      </div>

      <div className="pd-filter-bar">
        <div className="pd-filter-cell">
          <label className="pd-filter-label" htmlFor="pd-type">
            Type
          </label>

          <select
            id="pd-type"
            className="pd-select"
            value={type}
            onChange={(event) => handleTypeChange(event.target.value)}
          >
            {PRODUCT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pd-filter-cell">
          <label className="pd-filter-label" htmlFor="pd-category">
            Category
          </label>

          <select
            id="pd-category"
            className="pd-select"
            value={category}
            onChange={(event) => handleCategoryChange(event.target.value)}
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pd-filter-cell">
          <label className="pd-filter-label" htmlFor="pd-subcategory">
            Subcategory
          </label>

          <select
            id="pd-subcategory"
            className="pd-select"
            value={subcategory}
            disabled={!category}
            onChange={(event) => setSubcategory(event.target.value)}
          >
            <option value="">All Subcategories</option>

            {subcategories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="pd-toolbar">
        <select
          className="pd-sort"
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

        <button
          type="button"
          className="pd-clear"
          onClick={clearFilters}
        >
          Clear Filters
        </button>
      </div>

      {!hasActiveFilters && <FashionEntryCard />}

      <div className="pd-results">
        <span>
          <strong>{total}</strong> products found
        </span>

        {loading && <span>Loading...</span>}
      </div>

      {error && <p className="pd-error">{error}</p>}

      {!loading && products.length === 0 ? (
        <div className="pd-empty">
          <h3>No Products Found</h3>
          <p>Try changing your search or filters.</p>

          <button
            type="button"
            className="pd-clear"
            onClick={clearFilters}
          >
            Reset Filters
          </button>
        </div>
      ) : availableProducts.length === 0 && !loading ? (
        <div className="pd-empty">
          <h3>No Products Found</h3>
          <p>Try changing your search or filters.</p>

          <button
            type="button"
            className="pd-clear"
            onClick={clearFilters}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="pd-grid">
          {availableProducts.map((product) => {
            const sellingPrice = formatPrice(
              product.sellingPrice,
              product.currency
            );

            const originalPrice = formatPrice(
              product.originalPrice,
              product.currency
            );

            const discount = getDiscount(product);

            return (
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

                {sellingPrice && (
                  <div
                    className="pd-pricing"
                    aria-label="Product price"
                  >
                    <span className="pd-selling-price">
                      {sellingPrice}
                    </span>

                    {discount !== null && originalPrice && (
                      <>
                        <span className="pd-original-price">
                          {originalPrice}
                        </span>

                        <span className="pd-discount">
                          {discount}% OFF
                        </span>
                      </>
                    )}
                  </div>
                )}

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
            );
          })}
        </div>
      )}

      {hasMore && (
        <button
          type="button"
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
