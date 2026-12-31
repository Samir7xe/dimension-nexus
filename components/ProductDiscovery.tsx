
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

type ProductImage = {
  fileUrl?: string | null;
  altText?: string | null;
};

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
  logo?: ProductImage | null;
  mediaItems?: {
    media?: ProductImage | null;
  }[];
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

type ProductOption = {
  id: string;
  name: string;
  slug: string;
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

function getDiscount(product: Product): number | null {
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

function getProductImage(product: Product): ProductImage | null {
  const mainImage = product.mediaItems?.[0]?.media;

  if (mainImage?.fileUrl) {
    return mainImage;
  }

  return product.logo?.fileUrl ? product.logo : null;
}

export default function ProductDiscovery({
  initialProducts = [],
  categories: initialCategories = [],
}: {
  initialProducts?: Product[];
  categories?: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [productOptions, setProductOptions] = useState<ProductOption[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [sort, setSort] = useState("default");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(initialProducts.length);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const requestRef = useRef(0);
  const requestControllerRef = useRef<AbortController | null>(null);

  const hasActiveFilters = Boolean(
    search.trim() || type || category || selectedProduct
  );

  const availableProducts = useMemo(() => products, [products]);

  const loadProducts = useCallback(
    async (nextPage = 1, append = false) => {
      // Invalidate and cancel the previous request.
      const requestId = ++requestRef.current;

      requestControllerRef.current?.abort();

      const controller = new AbortController();
      requestControllerRef.current = controller;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (search.trim()) params.set("q", search.trim());
        if (type) params.set("type", type);
        if (category) params.set("category", category);
        if (selectedProduct) params.set("product", selectedProduct);

        if (sort !== "default") {
          params.set("sort", sort);
        }

        params.set("page", String(nextPage));
        params.set("limit", "24");

        const response = await fetch(
          `/api/products?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (requestId !== requestRef.current) return;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Products could not be loaded."
          );
        }

        setProducts((current) =>
          append
            ? [...current, ...(data.products || [])]
            : data.products || []
        );

        setProductOptions(
          Array.isArray(data.productOptions) ? data.productOptions : []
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
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError") ||
          requestId !== requestRef.current
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        if (requestId === requestRef.current) {
          requestControllerRef.current = null;
          setLoading(false);
        }
      }
    },
    [search, type, category, selectedProduct, sort]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(1, false);
    }, search ? 350 : 0);

    return () => {
      window.clearTimeout(timer);

      // Cancel any request started by this effect.
      requestControllerRef.current?.abort();
    };
  }, [loadProducts, search]);

  function handleTypeChange(value: string) {
    setType(value);
    setCategory("");
    setSelectedProduct("");
  }

  function handleCategoryChange(value: string) {
    setCategory(value);
    setSelectedProduct("");
  }

  function clearFilters() {
    setSearch("");
    setType("");
    setCategory("");
    setSelectedProduct("");
    setSort("default");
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
          min-height: 45px;
          padding: 0 15px;
          border: 1px solid var(--line);
          border-radius: 13px;
          outline: none;
          background: var(--panel);
          color: var(--text);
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
          margin-bottom: 17px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: rgba(10, 38, 49, .88);
          backdrop-filter: blur(14px);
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
          padding: 8px 10px 0;
          color: var(--muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .08em;
          text-transform: uppercase;
        }

        .pd-select {
          display: block;
          width: 100%;
          min-width: 0;
          height: 38px;
          padding: 0 23px 0 10px;
          border: 0;
          outline: none;
          appearance: none;
          background: transparent;
          color: var(--text);
          font-size: 10px;
          font-weight: 700;
          text-overflow: ellipsis;
          cursor: pointer;
        }

        .pd-select:focus-visible {
          box-shadow: inset 0 0 0 1px var(--cyan);
        }

        .pd-select:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .pd-filter-cell::after {
          content: "⌄";
          position: absolute;
          right: 8px;
          bottom: 10px;
          color: var(--cyan);
          font-size: 12px;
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
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 15px;
        }

        .pd-sort {
          max-width: 220px;
          min-height: 35px;
          padding: 0 10px;
          border: 1px solid var(--line);
          border-radius: 9px;
          background: var(--panel);
          color: var(--text);
          font-size: 10px;
          outline: none;
        }

        .pd-clear {
          padding: 8px 0;
          border: 0;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 10px;
          font-weight: 800;
        }

        .pd-results {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 12px;
          color: var(--muted);
          font-size: 10px;
        }

        .pd-results strong {
          color: var(--text);
        }

        .pd-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .pd-card {
          position: relative;
          display: block;
          min-width: 0;
          overflow: hidden;
          aspect-ratio: 3 / 4;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: #071d27;
          color: inherit;
          text-decoration: none;
          isolation: isolate;
          transition: border-color .2s ease, transform .2s ease;
        }

        .pd-card:hover {
          border-color: rgba(56, 223, 245, .6);
          transform: translateY(-2px);
        }

        .pd-image {
          position: absolute;
          inset: 0;
          z-index: -2;
          width: 100%;
          height: 100%;
          object-fit: cover;
          background:
            radial-gradient(
              circle at 50% 30%,
              rgba(56, 223, 245, .17),
              transparent 65%
            ),
            linear-gradient(145deg, #123b49, #071d27);
        }

        .pd-image-placeholder {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          color: rgba(103, 225, 235, .75);
          font-size: 36px;
        }

        .pd-image-overlay {
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
            180deg,
            rgba(0, 0, 0, .05) 25%,
            rgba(0, 0, 0, .25) 52%,
            rgba(0, 0, 0, .88) 100%
          );
        }

        .pd-card-top {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 5px;
          padding: 8px;
        }

        .pd-type-badge {
          max-width: 75%;
          overflow: hidden;
          padding: 5px 7px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 6px;
          background: rgba(4, 20, 27, .68);
          color: #e8ffff;
          font-size: 8px;
          font-weight: 800;
          text-overflow: ellipsis;
          white-space: nowrap;
          backdrop-filter: blur(8px);
        }

        .pd-featured {
          padding: 5px 7px;
          border: 1px solid rgba(255, 211, 112, .3);
          border-radius: 6px;
          background: rgba(4, 20, 27, .7);
          color: #ffe1a0;
          font-size: 8px;
          font-weight: 800;
        }

        .pd-card-bottom {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          padding: 10px;
        }

        .pd-heading {
          margin: 0 0 4px;
          overflow: hidden;
          color: #fff;
          font-size: clamp(10px, 1.2vw, 15px);
          font-weight: 850;
          line-height: 1.35;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .pd-category {
          overflow: hidden;
          margin-bottom: 7px;
          color: rgba(205, 239, 241, .78);
          font-size: 8px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .pd-pricing {
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 5px;
          min-width: 0;
        }

        .pd-selling-price {
          color: #70f0e1;
          font-size: clamp(10px, 1.3vw, 15px);
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .pd-original-price {
          color: rgba(255,255,255,.65);
          font-size: 8px;
          text-decoration: line-through;
          overflow-wrap: anywhere;
        }

        .pd-discount {
          padding: 3px 5px;
          border-radius: 5px;
          background: rgba(76, 227, 160, .16);
          color: #86f5b8;
          font-size: 8px;
          font-weight: 850;
        }

        .pd-verified {
          margin-top: 6px;
          color: #8ef5bd;
          font-size: 8px;
          font-weight: 800;
        }

        .pd-empty {
          padding: 38px 16px;
          border: 1px dashed var(--line);
          border-radius: 15px;
          color: var(--muted);
          text-align: center;
        }

        .pd-empty h3 {
          margin: 0 0 7px;
          color: var(--text);
          font-size: 15px;
        }

        .pd-empty p {
          font-size: 11px;
        }

        .pd-load-more {
          display: block;
          min-height: 40px;
          margin: 22px auto 0;
          padding: 0 19px;
          border: 1px solid var(--cyan);
          border-radius: 10px;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 10px;
          font-weight: 800;
        }

        .pd-load-more:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .pd-error {
          padding: 12px;
          color: #ffaaaa;
          text-align: center;
          font-size: 11px;
        }

        @media (max-width: 520px) {
          .pd-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 7px;
          }

          .pd-card {
            border-radius: 9px;
          }

          .pd-card-top {
            padding: 5px;
          }

          .pd-type-badge,
          .pd-featured {
            padding: 4px 5px;
            font-size: 6px;
          }

          .pd-card-bottom {
            padding: 6px;
          }

          .pd-heading {
            font-size: 9px;
          }

          .pd-category {
            margin-bottom: 4px;
            font-size: 7px;
          }

          .pd-selling-price {
            font-size: 9px;
          }

          .pd-original-price,
          .pd-discount {
            font-size: 6px;
          }

          .pd-verified {
            font-size: 6px;
          }

          .pd-filter-label {
            padding: 7px 5px 0;
            font-size: 7px;
          }

          .pd-select {
            height: 35px;
            padding-left: 5px;
            padding-right: 15px;
            font-size: 8px;
          }

          .pd-filter-cell::after {
            right: 5px;
            bottom: 9px;
            font-size: 10px;
          }
        }

        @media (max-width: 350px) {
          .pd-grid {
            gap: 5px;
          }

          .pd-card-bottom {
            padding: 5px;
          }

          .pd-heading {
            font-size: 8px;
          }

          .pd-selling-price {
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
          placeholder="Search products, apps or tools..."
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
            disabled={categories.length === 0}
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
          <label className="pd-filter-label" htmlFor="pd-product">
            Product
          </label>

          <select
            id="pd-product"
            className="pd-select"
            value={selectedProduct}
            onChange={(event) => setSelectedProduct(event.target.value)}
            disabled={productOptions.length === 0}
          >
            <option value="">All Products</option>

            {productOptions.map((item) => (
              <option key={item.id} value={item.slug}>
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
          <strong>{total}</strong>{" "}
          products found
        </span>

        {loading && <span>Loading...</span>}
      </div>

      {error && <p className="pd-error">{error}</p>}

      {!loading && !error && availableProducts.length === 0 ? (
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
          {availableProducts.map((product, index) => {
            const sellingPrice = formatPrice(
              product.sellingPrice,
              product.currency
            );

            const originalPrice = formatPrice(
              product.originalPrice,
              product.currency
            );

            const discount = getDiscount(product);
            const image = getProductImage(product);

            return (
              <Link
                className="pd-card"
                href={`/products/${product.slug}`}
                key={product.id}
                aria-label={`Open ${product.name}`}
              >
                {image?.fileUrl ? (
                  <img
                    className="pd-image"
                    src={image.fileUrl}
                    alt={image.altText || product.name}
                    loading={index < 6 ? "eager" : "lazy"}
                    fetchPriority={index < 2 ? "high" : "auto"}
                    decoding="async"
                  />
                ) : (
                  <div className="pd-image-placeholder" aria-hidden="true">
                    ✦
                  </div>
                )}

                <div className="pd-image-overlay" />

                <div className="pd-card-top">
                  <span className="pd-type-badge">
                    {product.type.replace(/_/g, " ")}
                  </span>

                  {product.isFeatured && (
                    <span className="pd-featured">FEATURED</span>
                  )}
                </div>

                <div className="pd-card-bottom">
                  <h3 className="pd-heading">{product.name}</h3>

                  <div className="pd-category">
                    {product.category?.name || "Dimension Nexus"}
                  </div>

                  {sellingPrice && (
                    <div className="pd-pricing">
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

                  {product.isVerified && (
                    <div className="pd-verified">✓ Verified Product</div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {hasMore && !selectedProduct && (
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
