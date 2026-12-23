
"use client";

import { useMemo, useState } from "react";
import { useProductData } from "@/components/ProductDataProvider";

type Product = {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  type: string;
  websiteUrl?: string | null;
  accessUrl?: string | null;
  developerName?: string | null;
  developerUrl?: string | null;
  documentationUrl?: string | null;
  supportUrl?: string | null;
  platforms?: string[];
  pricingModel?: string | null;
  licenseType?: string | null;
  category?: { name: string } | null;
  subcategory?: { name: string } | null;
  systemRequirements?: unknown;
  tags?: { id: string; name: string }[];
  rating?: { average: number; count: number };
  isVerified?: boolean;
  isFeatured?: boolean;
  _count?: {
    views: number;
    downloadEvents: number;
    wishlists: number;
  };
};

const MAX_COMPARE = 4;

function display(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Not specified";
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${String(item)}`)
      .join(" • ") || "Not specified";
  }

  return String(value);
}

function safeExternalUrl(value?: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export default function ProductComparison() {
  const {
    products: cachedProducts,
    productsReady,
    productsError,
    refreshAll,
  } = useProductData();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const products = useMemo(() => {
    return [...(cachedProducts as Product[])].sort((a, b) => {
      const downloadsDifference =
        (b._count?.downloadEvents ?? 0) -
        (a._count?.downloadEvents ?? 0);

      if (downloadsDifference !== 0) {
        return downloadsDifference;
      }

      return (
        (b._count?.views ?? 0) -
        (a._count?.views ?? 0)
      );
    });
  }, [cachedProducts]);

  const loading = !productsReady && !productsError;

  const error = productsError
    ? "Products could not be loaded."
    : "";

  const selectedProducts = useMemo(
    () =>
      selectedIds
        .map((id) => products.find((product) => product.id === id))
        .filter((product): product is Product => Boolean(product)),
    [products, selectedIds]
  );

  const availableProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      if (selectedIds.includes(product.id)) return false;

      return (
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.type.toLowerCase().includes(query) ||
        product.developerName?.toLowerCase().includes(query)
      );
    });
  }, [products, selectedIds, search]);

  function addProduct(id: string) {
    setSelectedIds((current) =>
      current.length >= MAX_COMPARE || current.includes(id)
        ? current
        : [...current, id]
    );
  }

  function removeProduct(id: string) {
    setSelectedIds((current) =>
      current.filter((item) => item !== id)
    );
  }

  function clearComparison() {
    setSelectedIds([]);
  }

  const rows: {
    label: string;
    value: (product: Product) => React.ReactNode;
  }[] = [
    { label: "Product Type", value: (p) => p.type.replace(/_/g, " ") },
    { label: "Category", value: (p) => p.category?.name },
    { label: "Subcategory", value: (p) => p.subcategory?.name },
    { label: "Developer", value: (p) => p.developerName },
    { label: "Platforms", value: (p) => display(p.platforms) },
    { label: "Pricing", value: (p) => p.pricingModel },
    { label: "License", value: (p) => p.licenseType },
    {
      label: "Rating",
      value: (p) =>
        p.rating && p.rating.count > 0
          ? `★ ${p.rating.average} / 5 (${p.rating.count} reviews)`
          : "No reviews yet",
    },
    {
      label: "Verification",
      value: (p) => p.isVerified ? "✓ Verified" : "Not verified",
    },
    {
      label: "Featured",
      value: (p) => p.isFeatured ? "Yes" : "No",
    },
    {
      label: "System Requirements",
      value: (p) => display(p.systemRequirements),
    },
    {
      label: "Tags",
      value: (p) => display(p.tags?.map((tag) => tag.name)),
    },
  ];

  return (
    <section className="pc-root">
      <style>{`
        .pc-root {
          width: 100%;
          color: #eaf4ff;
        }

        .pc-picker {
          padding: 18px;
          border: 1px solid #263e57;
          border-radius: 16px;
          background: #0d1b2e;
        }

        .pc-picker h2 {
          margin: 0 0 8px;
          font-size: 18px;
        }

        .pc-muted {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .pc-search {
          width: 100%;
          margin: 14px 0;
          padding: 13px;
          border: 1px solid #344b63;
          border-radius: 10px;
          outline: none;
          background: #071321;
          color: #eaf4ff;
          font: inherit;
          font-size: 13px;
        }

        .pc-search:focus {
          border-color: #22d3ee;
        }

        .pc-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
        }

        .pc-option {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          min-width: 0;
          padding: 11px;
          border: 1px solid #29435b;
          border-radius: 10px;
          background: #102139;
        }

        .pc-option strong {
          display: block;
          overflow-wrap: anywhere;
          font-size: 12px;
        }

        .pc-option small {
          display: block;
          margin-top: 4px;
          color: #91a8c2;
          font-size: 10px;
        }

        .pc-add,
        .pc-remove,
        .pc-clear,
        .pc-retry {
          flex-shrink: 0;
          border: 0;
          border-radius: 8px;
          padding: 8px 10px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .pc-add {
          background: #0e7490;
          color: white;
        }

        .pc-add:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .pc-remove {
          background: #42212c;
          color: #ff9eac;
        }

        .pc-clear {
          border: 1px solid #42556b;
          background: transparent;
          color: #c4d4e5;
        }

        .pc-retry {
          margin-top: 10px;
          background: #0e7490;
          color: white;
        }

        .pc-selected {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin: 18px 0 12px;
        }

        .pc-selected strong {
          font-size: 13px;
        }

        .pc-table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #263e57;
          border-radius: 14px;
          background: #0c192b;
        }

        .pc-table {
          width: 100%;
          min-width: 580px;
          border-collapse: collapse;
          text-align: left;
        }

        .pc-table th,
        .pc-table td {
          padding: 13px;
          border-bottom: 1px solid #243950;
          vertical-align: top;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .pc-table th {
          background: #10243a;
          color: #eaf4ff;
          font-size: 12px;
        }

        .pc-table th:first-child,
        .pc-table td:first-child {
          width: 145px;
          color: #8fa8c1;
          font-weight: 800;
        }

        .pc-product-name {
          display: block;
          margin-bottom: 8px;
          color: #67e8f9;
          text-decoration: none;
        }

        .pc-link {
          display: inline-block;
          margin-top: 8px;
          color: #22d3ee;
          text-decoration: none;
        }

        .pc-empty {
          padding: 35px 15px;
          text-align: center;
          color: #91a8c2;
          border: 1px dashed #344b63;
          border-radius: 13px;
        }

        .pc-error {
          color: #fca5a5;
          font-size: 12px;
        }

        @media(max-width: 600px) {
          .pc-options {
            grid-template-columns: 1fr;
          }

          .pc-picker {
            padding: 13px;
          }
        }
      `}</style>

      <div className="pc-picker">
        <h2>Select Products to Compare</h2>

        <p className="pc-muted">
          Choose between 2 and 4 published products.
          You can remove a product at any time.
        </p>

        <input
          className="pc-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products or developers..."
          aria-label="Search products to compare"
        />

        {loading && (
          <p className="pc-muted">Loading products...</p>
        )}

        {error && (
          <div className="pc-error" role="alert">
            <p>{error}</p>

            <button
              className="pc-retry"
              type="button"
              onClick={() => void refreshAll()}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && availableProducts.length === 0 && (
          <p className="pc-muted">
            No more matching products available.
          </p>
        )}

        <div className="pc-options">
          {availableProducts.slice(0, 12).map((product) => (
            <div className="pc-option" key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <small>{product.type.replace(/_/g, " ")}</small>
              </div>

              <button
                className="pc-add"
                type="button"
                disabled={selectedIds.length >= MAX_COMPARE}
                onClick={() => addProduct(product.id)}
              >
                Add +
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="pc-selected">
        <strong>
          Comparison: {selectedProducts.length} / {MAX_COMPARE}
        </strong>

        <button
          className="pc-clear"
          type="button"
          onClick={clearComparison}
          disabled={selectedProducts.length === 0}
        >
          Clear All
        </button>
      </div>

      {selectedProducts.length < 2 ? (
        <div className="pc-empty">
          Select at least two products to see their comparison.
        </div>
      ) : (
        <div className="pc-table-wrap">
          <table className="pc-table">
            <thead>
              <tr>
                <th>Specifications</th>

                {selectedProducts.map((product) => (
                  <th key={product.id}>
                    <a
                      className="pc-product-name"
                      href={`/products/${product.slug}`}
                    >
                      {product.name}
                    </a>

                    <button
                      className="pc-remove"
                      type="button"
                      onClick={() => removeProduct(product.id)}
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>Description</td>

                {selectedProducts.map((product) => (
                  <td key={product.id}>
                    {product.shortDescription || "Not specified"}
                  </td>
                ))}
              </tr>

              {rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>

                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      {row.value(product)}
                    </td>
                  ))}
                </tr>
              ))}

              {[
                { label: "Website", field: "websiteUrl" as const },
                { label: "Access", field: "accessUrl" as const },
                { label: "Documentation", field: "documentationUrl" as const },
                { label: "Support", field: "supportUrl" as const },
              ].map((item) => (
                <tr key={item.field}>
                  <td>{item.label}</td>

                  {selectedProducts.map((product) => {
                    const url = safeExternalUrl(product[item.field]);

                    return (
                      <td key={product.id}>
                        {url ? (
                          <a
                            className="pc-link"
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open link ↗
                          </a>
                        ) : (
                          "Not available"
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
