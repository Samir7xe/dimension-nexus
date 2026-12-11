"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  type: string;
  publishStatus: string;
  isVisible: boolean;
};

type Tag = {
  id: string;
  name: string;
  slug: string;
};

type ProductApiResponse = {
  success?: boolean;
  message?: string;
  products?: Product[];
};

type RelationResponse = {
  success?: boolean;
  message?: string;
  alternatives?: Array<{
    id: string;
    product: {
      id: string;
    };
  }>;
  tags?: Tag[];
};

export default function AdminProductRelations() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedAlternatives, setSelectedAlternatives] = useState<string[]>([]);
  const [tagText, setTagText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedId),
    [products, selectedId]
  );

  const availableProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.id !== selectedId &&
          product.publishStatus === "published" &&
          product.isVisible
      ),
    [products, selectedId]
  );

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/products", {
        cache: "no-store",
      });

      const data = (await response.json()) as ProductApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load products.");
      }

      const list = data.products ?? [];
      setProducts(list);

      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product loading failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadRelations(productId: string) {
    if (!productId) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const [alternativeResponse, tagResponse] = await Promise.all([
        fetch(
          `/api/admin/products/${encodeURIComponent(productId)}/alternatives`,
          { cache: "no-store" }
        ),
        fetch(
          `/api/admin/products/${encodeURIComponent(productId)}/tags`,
          { cache: "no-store" }
        ),
      ]);

      const alternatives = (await alternativeResponse.json()) as RelationResponse;
      const tags = (await tagResponse.json()) as RelationResponse;

      if (!alternativeResponse.ok || !alternatives.success) {
        throw new Error(
          alternatives.message || "Could not load alternatives."
        );
      }

      if (!tagResponse.ok || !tags.success) {
        throw new Error(tags.message || "Could not load product tags.");
      }

      setSelectedAlternatives(
        (alternatives.alternatives ?? []).map((item) => item.product.id)
      );

      setTagText(
        (tags.tags ?? []).map((tag) => tag.name).join(", ")
      );
    } catch (err) {
      setSelectedAlternatives([]);
      setTagText("");
      setError(
        err instanceof Error ? err.message : "Could not load product relations."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadRelations(selectedId);
    }
  }, [selectedId]);

  function toggleAlternative(productId: string) {
    setSelectedAlternatives((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  }

  async function saveAlternatives() {
    if (!selectedId) return;

    setSaving("alternatives");
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(selectedId)}/alternatives`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productIds: selectedAlternatives,
          }),
        }
      );

      const data = (await response.json()) as RelationResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not save alternatives.");
      }

      setMessage("Alternative Products successfully updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Saving alternatives failed."
      );
    } finally {
      setSaving("");
    }
  }

  async function saveTags() {
    if (!selectedId) return;

    const tags = tagText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tags.length > 20) {
      setError("একটি Product-এ সর্বোচ্চ ২০টি Tag রাখা যাবে।");
      return;
    }

    setSaving("tags");
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(selectedId)}/tags`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tags }),
        }
      );

      const data = (await response.json()) as RelationResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not save tags.");
      }

      setMessage("Product Tags successfully updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Saving tags failed."
      );
    } finally {
      setSaving("");
    }
  }

  return (
    <section className="relations-root">
      <div className="relations-heading">
        <div>
          <span className="relations-eyebrow">PRODUCT ORGANIZATION</span>
          <h2>Product Relations Manager</h2>
          <p>
            Manage Alternative Products and Tags for every published product.
          </p>
        </div>

        <button
          type="button"
          className="relations-refresh"
          onClick={() => void loadProducts()}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {message && (
        <div className="relations-message success" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="relations-message error" role="alert">
          {error}
        </div>
      )}

      {loading && products.length === 0 ? (
        <div className="relations-empty">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="relations-empty">
          No products found. Create a product first.
        </div>
      ) : (
        <>
          <div className="relations-panel">
            <label htmlFor="relations-product">
              Select Product
              <select
                id="relations-product"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                disabled={Boolean(saving)}
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {product.publishStatus}
                  </option>
                ))}
              </select>
            </label>

            {selectedProduct && (
              <div className="relations-selected">
                <strong>{selectedProduct.name}</strong>
                <code>/{selectedProduct.slug}</code>
                <span>{selectedProduct.type.replaceAll("_", " ")}</span>
              </div>
            )}
          </div>

          <div className="relations-panel">
            <div className="relations-section-heading">
              <div>
                <span className="relations-number">01</span>
                <h3>Alternative Products</h3>
              </div>
              <span className="relations-count">
                {selectedAlternatives.length}/20 selected
              </span>
            </div>

            <p className="relations-help">
              Select other published products that should appear as alternatives
              on this product's public page.
            </p>

            {availableProducts.length === 0 ? (
              <div className="relations-empty">
                No other published and visible products are available.
              </div>
            ) : (
              <div className="relations-product-list">
                {availableProducts.map((product) => {
                  const checked = selectedAlternatives.includes(product.id);
                  const limitReached =
                    selectedAlternatives.length >= 20 && !checked;

                  return (
                    <label
                      className={`relations-product-option ${
                        checked ? "selected" : ""
                      }`}
                      key={product.id}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={limitReached || Boolean(saving)}
                        onChange={() => toggleAlternative(product.id)}
                      />
                      <span className="relations-checkmark" />
                      <span className="relations-product-info">
                        <strong>{product.name}</strong>
                        <small>
                          {product.type.replaceAll("_", " ")} · /{product.slug}
                        </small>
                      </span>
                      {checked && (
                        <span className="relations-selected-label">
                          Selected
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="relations-save"
              onClick={() => void saveAlternatives()}
              disabled={Boolean(saving) || loading}
            >
              {saving === "alternatives"
                ? "Saving..."
                : "Save Alternative Products"}
            </button>
          </div>

          <div className="relations-panel">
            <div className="relations-section-heading">
              <div>
                <span className="relations-number">02</span>
                <h3>Product Tags</h3>
              </div>
              <span className="relations-count">Maximum 20</span>
            </div>

            <p className="relations-help">
              Add searchable tags separated by commas. Example:
              Productivity, Android, Free.
            </p>

            <label htmlFor="relations-tags">
              Tags
              <textarea
                id="relations-tags"
                rows={4}
                maxLength={1000}
                value={tagText}
                onChange={(event) => setTagText(event.target.value)}
                placeholder="Productivity, Android, Free"
                disabled={Boolean(saving)}
              />
            </label>

            <div className="relations-tag-preview">
              {tagText
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean)
                .map((tag, index) => (
                  <span key={`${tag}-${index}`}>{tag}</span>
                ))}
            </div>

            <button
              type="button"
              className="relations-save"
              onClick={() => void saveTags()}
              disabled={Boolean(saving) || loading}
            >
              {saving === "tags" ? "Saving..." : "Save Product Tags"}
            </button>
          </div>
        </>
      )}

      <style jsx>{`
        .relations-root {
          display: grid;
          gap: 18px;
          width: 100%;
          color: #eaf4ff;
        }

        .relations-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        .relations-eyebrow {
          color: #69dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .relations-heading h2 {
          margin: 7px 0;
          font-size: clamp(20px, 4vw, 26px);
        }

        .relations-heading p,
        .relations-help {
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.8;
        }

        .relations-refresh,
        .relations-save {
          min-height: 40px;
          padding: 10px 15px;
          border: 1px solid #286b7d;
          border-radius: 9px;
          background: #123748;
          color: #8cecff;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .relations-save {
          width: 100%;
          margin-top: 15px;
          border: 0;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
        }

        .relations-refresh:disabled,
        .relations-save:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .relations-panel {
          display: grid;
          gap: 13px;
          min-width: 0;
          padding: 17px;
          border: 1px solid #29445d;
          border-radius: 14px;
          background: linear-gradient(145deg, #102239, #0b192b);
        }

        .relations-panel label {
          display: grid;
          gap: 8px;
          color: #b7c8dc;
          font-size: 11px;
          font-weight: 750;
        }

        .relations-panel select,
        .relations-panel textarea {
          width: 100%;
          min-width: 0;
          padding: 12px;
          border: 1px solid #304a63;
          border-radius: 9px;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
        }

        .relations-panel textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .relations-selected {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 9px;
          padding: 11px;
          border: 1px solid #286176;
          border-radius: 9px;
          background: #0b2030;
        }

        .relations-selected strong {
          color: #8cecff;
          font-size: 12px;
        }

        .relations-selected code,
        .relations-selected span {
          color: #91a8c2;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .relations-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .relations-section-heading > div {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .relations-number {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border: 1px solid #286176;
          border-radius: 10px;
          background: #10344a;
          color: #76e4df;
          font-size: 10px;
          font-weight: 900;
        }

        .relations-section-heading h3 {
          margin: 0;
          font-size: 14px;
        }

        .relations-count {
          color: #70dfda;
          font-size: 10px;
          font-weight: 800;
        }

        .relations-help {
          margin: 0;
        }

        .relations-product-list {
          display: grid;
          gap: 8px;
          max-height: 440px;
          overflow-y: auto;
        }

        .relations-product-option {
          display: flex !important;
          grid-template-columns: none;
          align-items: center;
          gap: 11px !important;
          padding: 11px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0b1d30;
          cursor: pointer;
        }

        .relations-product-option.selected {
          border-color: #3caaa8;
          background: #10313a;
        }

        .relations-product-option input {
          width: 17px;
          height: 17px;
          accent-color: #54d6d6;
          flex-shrink: 0;
        }

        .relations-product-info {
          display: grid;
          gap: 4px;
          min-width: 0;
          flex: 1;
        }

        .relations-product-info strong {
          color: #e5f4ff;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .relations-product-info small {
          color: #8fa8c0;
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        .relations-selected-label {
          color: #8af0c9;
          font-size: 9px;
          font-weight: 800;
        }

        .relations-tag-preview {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .relations-tag-preview span {
          padding: 6px 9px;
          border: 1px solid #31546b;
          border-radius: 7px;
          background: #0b2030;
          color: #a9dce9;
          font-size: 10px;
        }

        .relations-message,
        .relations-empty {
          padding: 13px;
          border-radius: 10px;
          font-size: 11px;
          line-height: 1.7;
        }

        .relations-message.success {
          border: 1px solid #286b61;
          background: #102e30;
          color: #8ce8d7;
        }

        .relations-message.error {
          border: 1px solid #87434c;
          background: #321c2a;
          color: #ffbdc5;
        }

        .relations-empty {
          border: 1px dashed #36516c;
          color: #91a8c2;
          text-align: center;
        }

        @media (max-width: 480px) {
          .relations-panel {
            padding: 13px;
          }

          .relations-product-option {
            align-items: flex-start !important;
          }

          .relations-selected-label {
            display: none;
          }
        }
      `}</style>
    </section>
  );
  }
        
