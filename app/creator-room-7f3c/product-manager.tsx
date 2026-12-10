
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Category = {
  id: string;
  name: string;
  subcategories: {
    id: string;
    name: string;
    categoryId: string;
  }[];
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription?: string | null;
  type?: string;
  status: string;
  publishStatus?: string;
  isFeatured?: boolean;
  isVisible?: boolean;
  displayOrder?: number;
  priority?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  canonicalUrl?: string | null;
  categoryId?: string | null;
  subcategoryId?: string | null;
  category?: { id?: string; name: string } | null;
  subcategory?: { id?: string; name: string } | null;
  downloadConfig?: {
    mode: string;
    isEnabled: boolean;
    apkUrl?: string | null;
    playStoreUrl?: string | null;
    comingSoonMessage?: string | null;
  } | null;
  createdAt: string;
};

const PRODUCT_TYPES = [
  ["ANDROID_APK", "Android APK"],
  ["PLAY_STORE_APP", "Play Store App"],
  ["WEBSITE", "Website"],
  ["WEB_APP", "Web App"],
  ["ONLINE_TOOL", "Online Tool"],
  ["DIGITAL_PRODUCT", "Other Digital Product"],
];

const DOWNLOAD_MODES = [
  ["APK", "APK Download"],
  ["PLAY_STORE", "Google Play Store"],
  ["COMING_SOON", "Coming Soon"],
];

const PUBLISH_STATUSES = [
  ["draft", "Draft"],
  ["published", "Published"],
  ["archived", "Archived"],
];

export default function ProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState("DIGITAL_PRODUCT");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [publishStatus, setPublishStatus] = useState("draft");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [priority, setPriority] = useState("0");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const [downloadMode, setDownloadMode] = useState("");
  const [apkUrl, setApkUrl] = useState("");
  const [playStoreUrl, setPlayStoreUrl] = useState("");
  const [comingSoonMessage, setComingSoonMessage] = useState("");

  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");

  const [showSeo, setShowSeo] = useState(false);

  const selectedCategory = categories.find(
    (category) => category.id === categoryId
  );

  const availableSubcategories = selectedCategory?.subcategories || [];

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) =>
      [
        product.name,
        product.slug,
        product.description || "",
        product.category?.name || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [products, search]);

  const loadProducts = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/products", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Products could not load.");
      }

      setProducts(data.products || []);
      setCategories(data.categories || []);
      setMessage("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function updateName(value: string) {
    setName(value);

    if (!editingId) {
      setSlug(
        value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  }

  function updateCategory(value: string) {
    setCategoryId(value);
    setSubcategoryId("");
  }

  function resetForm() {
    setEditingId("");
    setName("");
    setSlug("");
    setType("DIGITAL_PRODUCT");
    setDescription("");
    setShortDescription("");
    setCategoryId("");
    setSubcategoryId("");
    setPublishStatus("draft");
    setDisplayOrder("0");
    setPriority("0");
    setIsFeatured(false);
    setIsVisible(true);
    setDownloadMode("");
    setApkUrl("");
    setPlayStoreUrl("");
    setComingSoonMessage("");
    setSeoTitle("");
    setSeoDescription("");
    setSeoKeywords("");
    setCanonicalUrl("");
    setShowSeo(false);
  }

  function startEditing(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setSlug(product.slug);
    setType(product.type || "DIGITAL_PRODUCT");
    setDescription(product.description || "");
    setShortDescription(product.shortDescription || "");
    setCategoryId(product.categoryId || product.category?.id || "");
    setSubcategoryId(
      product.subcategoryId || product.subcategory?.id || ""
    );
    setPublishStatus(product.publishStatus || product.status || "draft");
    setDisplayOrder(String(product.displayOrder ?? 0));
    setPriority(String(product.priority ?? 0));
    setIsFeatured(Boolean(product.isFeatured));
    setIsVisible(product.isVisible !== false);

    setDownloadMode(product.downloadConfig?.mode || "");
    setApkUrl(product.downloadConfig?.apkUrl || "");
    setPlayStoreUrl(product.downloadConfig?.playStoreUrl || "");
    setComingSoonMessage(
      product.downloadConfig?.comingSoonMessage || ""
    );

    setSeoTitle(product.seoTitle || "");
    setSeoDescription(product.seoDescription || "");
    setSeoKeywords(product.seoKeywords || "");
    setCanonicalUrl(product.canonicalUrl || "");
    setShowSeo(true);
    setMessage("");

    document.getElementById("pm-product-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      ...(editingId ? { id: editingId } : {}),
      name,
      slug,
      type,
      description,
      shortDescription,
      categoryId,
      subcategoryId,
      publishStatus,
      displayOrder: Number(displayOrder),
      priority: Number(priority),
      isFeatured,
      isVisible,
      downloadMode,
      apkUrl,
      playStoreUrl,
      comingSoonMessage,
      seoTitle,
      seoDescription,
      seoKeywords,
      canonicalUrl,
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            (editingId ? "Product update failed." : "Product creation failed.")
        );
      }

      if (editingId) {
        setProducts((current) =>
          current.map((product) =>
            product.id === editingId ? data.product : product
          )
        );
      } else {
        setProducts((current) => [data.product, ...current]);
      }

      resetForm();
      setMessage(
        editingId
          ? "Product successfully updated."
          : "Product successfully created."
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Product deletion failed.");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) {
        resetForm();
      }

      setMessage("Product deleted successfully.");
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not delete product."
      );
      setMessageType("error");
    } finally {
      setDeletingId("");
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    borderRadius: 10,
    border: "1px solid #30445f",
    background: "#091426",
    color: "#f4f7ff",
    fontSize: 13,
    outline: "none",
    marginTop: 7,
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    color: "#b7c8dc",
    fontSize: 12,
    fontWeight: 600,
  };

  const sectionStyle: React.CSSProperties = {
    padding: 17,
    borderRadius: 14,
    border: "1px solid #263b55",
    background: "#0e1b2e",
    display: "grid",
    gap: 14,
  };

  const headingStyle: React.CSSProperties = {
    color: "#eaf4ff",
    fontSize: 14,
    fontWeight: 800,
    margin: 0,
  };

  const buttonStyle: React.CSSProperties = {
    border: "1px solid #36516c",
    borderRadius: 10,
    padding: "11px 14px",
    color: "#c5e8f5",
    background: "#172a40",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 700,
  };

  return (
    <section className="pm-root">
      <div className="pm-heading">
        <div>
          <span className="pm-eyebrow">PRODUCT DATABASE</span>
          <h2>Product Management</h2>
          <p>Create, edit and organize all your digital products.</p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          onClick={() => void loadProducts()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Products"}
        </button>
      </div>

      {message && (
        <div className={`pm-message ${messageType}`} role="status">
          {message}
        </div>
      )}

      <form
        id="pm-product-form"
        onSubmit={saveProduct}
        className="pm-form"
      >
        {editingId && (
          <div className="pm-edit-banner">
            <div>
              <strong>Editing Product</strong>
              <small>Changes will be saved to the existing product.</small>
            </div>
            <button type="button" onClick={resetForm}>
              Cancel Editing
            </button>
          </div>
        )}

        <section style={sectionStyle}>
          <div>
            <span className="pm-eyebrow">01 · BASIC INFORMATION</span>
            <h3 style={headingStyle}>Product Details</h3>
          </div>

          <label style={labelStyle}>
            Product Name *
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => updateName(event.target.value)}
              placeholder="Enter product name"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Unique URL Slug *
            <input
              required
              maxLength={140}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={slug}
              onChange={(event) => setSlug(event.target.value.toLowerCase())}
              placeholder="my-digital-product"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Product Type *
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              style={inputStyle}
            >
              {PRODUCT_TYPES.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Short Description
            <textarea
              rows={2}
              maxLength={2000}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              placeholder="A short introduction to this product"
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </label>

          <label style={labelStyle}>
            Full Description
            <textarea
              rows={5}
              maxLength={20000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Write the full product description"
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </label>
        </section>

        <section style={sectionStyle}>
          <div>
            <span className="pm-eyebrow">02 · ORGANIZATION</span>
            <h3 style={headingStyle}>Category & Subcategory</h3>
          </div>

          <label style={labelStyle}>
            Category
            <select
              value={categoryId}
              onChange={(event) => updateCategory(event.target.value)}
              style={inputStyle}
            >
              <option value="">No category selected</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Subcategory
            <select
              value={subcategoryId}
              onChange={(event) => setSubcategoryId(event.target.value)}
              disabled={!categoryId || availableSubcategories.length === 0}
              style={inputStyle}
            >
              <option value="">No subcategory selected</option>
              {availableSubcategories.map((subcategory) => (
                <option key={subcategory.id} value={subcategory.id}>
                  {subcategory.name}
                </option>
              ))}
            </select>
          </label>

          {categories.length === 0 && (
            <p className="pm-hint">
              No categories are available yet. Create categories in the
              Categories section first.
            </p>
          )}
        </section>

        <section style={sectionStyle}>
          <div>
            <span className="pm-eyebrow">03 · DOWNLOAD OPTIONS</span>
            <h3 style={headingStyle}>Download Configuration</h3>
            <p className="pm-hint">
              Select one download method. Leave it unselected if this product
              does not have a download button.
            </p>
          </div>

          <label style={labelStyle}>
            Download Mode
            <select
              value={downloadMode}
              onChange={(event) => setDownloadMode(event.target.value)}
              style={inputStyle}
            >
              <option value="">No download button</option>
              {DOWNLOAD_MODES.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {downloadMode === "APK" && (
            <label style={labelStyle}>
              APK Download URL
              <input
                type="url"
                value={apkUrl}
                onChange={(event) => setApkUrl(event.target.value)}
                placeholder="https://example.com/app.apk"
                style={inputStyle}
              />
            </label>
          )}

          {downloadMode === "PLAY_STORE" && (
            <label style={labelStyle}>
              Google Play Store URL
              <input
                type="url"
                value={playStoreUrl}
                onChange={(event) => setPlayStoreUrl(event.target.value)}
                placeholder="https://play.google.com/store/apps/..."
                style={inputStyle}
              />
            </label>
          )}

          {downloadMode === "COMING_SOON" && (
            <label style={labelStyle}>
              Coming Soon Message
              <input
                maxLength={500}
                value={comingSoonMessage}
                onChange={(event) => setComingSoonMessage(event.target.value)}
                placeholder="This product will be available soon."
                style={inputStyle}
              />
            </label>
          )}
        </section>

        <section style={sectionStyle}>
          <div>
            <span className="pm-eyebrow">04 · PUBLISHING</span>
            <h3 style={headingStyle}>Visibility & Display Control</h3>
          </div>

          <label style={labelStyle}>
            Publishing Status
            <select
              value={publishStatus}
              onChange={(event) => setPublishStatus(event.target.value)}
              style={inputStyle}
            >
              {PUBLISH_STATUSES.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="pm-two-columns">
            <label style={labelStyle}>
              Display Order
              <input
                type="number"
                min="0"
                max="100000"
                value={displayOrder}
                onChange={(event) => setDisplayOrder(event.target.value)}
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              Priority
              <input
                type="number"
                min="0"
                max="100000"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                style={inputStyle}
              />
            </label>
          </div>

          <label className="pm-check">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(event) => setIsFeatured(event.target.checked)}
            />
            <span>Mark as Featured Product</span>
          </label>

          <label className="pm-check">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(event) => setIsVisible(event.target.checked)}
            />
            <span>Visible on Website</span>
          </label>
        </section>

        <section style={sectionStyle}>
          <button
            type="button"
            className="pm-accordion"
            onClick={() => setShowSeo((current) => !current)}
            aria-expanded={showSeo}
          >
            <span>
              <span className="pm-eyebrow">05 · SEARCH OPTIMIZATION</span>
              <strong>SEO Information</strong>
            </span>
            <span className="pm-toggle">{showSeo ? "Hide" : "Show"}</span>
          </button>

          {showSeo && (
            <div className="pm-seo-fields">
              <label style={labelStyle}>
                SEO Title
                <input
                  maxLength={70}
                  value={seoTitle}
                  onChange={(event) => setSeoTitle(event.target.value)}
                  placeholder="Search engine title"
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                SEO Description
                <textarea
                  rows={3}
                  maxLength={320}
                  value={seoDescription}
                  onChange={(event) => setSeoDescription(event.target.value)}
                  placeholder="Search engine description"
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </label>

              <label style={labelStyle}>
                SEO Keywords
                <input
                  maxLength={500}
                  value={seoKeywords}
                  onChange={(event) => setSeoKeywords(event.target.value)}
                  placeholder="keyword one, keyword two"
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Canonical URL
                <input
                  type="url"
                  maxLength={500}
                  value={canonicalUrl}
                  onChange={(event) => setCanonicalUrl(event.target.value)}
                  placeholder="https://example.com/product"
                  style={inputStyle}
                />
              </label>
            </div>
          )}
        </section>

        <div className="pm-actions">
          <button
            type="button"
            style={buttonStyle}
            onClick={resetForm}
            disabled={saving}
          >
            {editingId ? "Cancel Changes" : "Clear Form"}
          </button>

          <button type="submit" className="pm-submit" disabled={saving}>
            {saving
              ? "Saving Product..."
              : editingId
                ? "Save Product Changes"
                : "Create Product"}
          </button>
        </div>
      </form>

      <section className="pm-saved">
        <div className="pm-saved-heading">
          <div>
            <span className="pm-eyebrow">DATABASE RECORDS</span>
            <h3>Saved Products ({products.length})</h3>
          </div>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products by name, slug or category..."
          style={inputStyle}
        />

        {loading ? (
          <p className="pm-hint">Loading products...</p>
        ) : filteredProducts.length === 0 ? (
          <div className="pm-empty">
            {products.length === 0
              ? "No products have been created yet."
              : "No products match your search."}
          </div>
        ) : (
          <div className="pm-product-list">
            {filteredProducts.map((product) => (
              <article className="pm-product" key={product.id}>
                <div className="pm-product-top">
                  <div>
                    <strong>{product.name}</strong>
                    <small>/{product.slug}</small>
                  </div>

                  <span className="pm-status">
                    {product.publishStatus || product.status}
                  </span>
                </div>

                {product.description && <p>{product.description}</p>}

                <div className="pm-product-meta">
                  <span>
                    {PRODUCT_TYPES.find(
                      ([value]) => value === product.type
                    )?.[1] || "Digital Product"}
                  </span>

                  {product.category?.name && (
                    <span>{product.category.name}</span>
                  )}

                  {product.subcategory?.name && (
                    <span>{product.subcategory.name}</span>
                  )}

                  {product.downloadConfig?.mode && (
                    <span>
                      {product.downloadConfig.mode.replace("_", " ")}
                    </span>
                  )}

                  {product.isFeatured && <span>Featured</span>}
                  <span>{product.isVisible ? "Visible" : "Hidden"}</span>
                </div>

                <div className="pm-product-actions">
                  <button
                    type="button"
                    className="pm-edit-button"
                    onClick={() => startEditing(product)}
                    disabled={Boolean(deletingId)}
                  >
                    Edit Product
                  </button>

                  <button
                    type="button"
                    className="pm-delete-button"
                    onClick={() => void deleteProduct(product)}
                    disabled={Boolean(deletingId)}
                  >
                    {deletingId === product.id
                      ? "Deleting..."
                      : "Delete Product"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <style jsx>{`
        .pm-root {
          width: 100%;
          margin-top: 30px;
          color: #eaf4ff;
        }

        .pm-heading,
        .pm-saved-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 18px;
        }

        .pm-heading h2,
        .pm-saved-heading h3 {
          margin: 7px 0;
          font-size: 21px;
        }

        .pm-heading p,
        .pm-hint {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
          margin: 5px 0 0;
        }

        .pm-eyebrow {
          display: block;
          color: #22d3ee;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
          margin-bottom: 7px;
        }

        .pm-form {
          display: grid;
          gap: 13px;
          scroll-margin-top: 100px;
        }

        .pm-edit-banner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          padding: 15px;
          border: 1px solid #247c91;
          border-radius: 12px;
          background: #103244;
        }

        .pm-edit-banner div {
          display: grid;
          gap: 5px;
        }

        .pm-edit-banner strong {
          color: #8cecff;
          font-size: 13px;
        }

        .pm-edit-banner small {
          color: #a8c8d8;
          font-size: 11px;
        }

        .pm-edit-banner button {
          padding: 9px 12px;
          border: 1px solid #42718a;
          border-radius: 8px;
          background: #172a40;
          color: #eaf4ff;
          cursor: pointer;
          font-size: 11px;
          font-weight: 700;
        }

        .pm-two-columns {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .pm-check {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #c4d4e8;
          font-size: 12px;
          cursor: pointer;
        }

        .pm-check input {
          width: 17px;
          height: 17px;
          accent-color: #22d3ee;
        }

        .pm-accordion {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border: 0;
          background: transparent;
          color: #eaf4ff;
          text-align: left;
          cursor: pointer;
          padding: 0;
        }

        .pm-accordion strong {
          display: block;
          font-size: 14px;
        }

        .pm-toggle {
          padding: 8px 12px;
          border: 1px solid #36516c;
          border-radius: 8px;
          background: #172a40;
          color: #a9eafa;
          font-size: 11px;
        }

        .pm-seo-fields {
          display: grid;
          gap: 14px;
        }

        .pm-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .pm-submit {
          border: 0;
          border-radius: 10px;
          padding: 13px 20px;
          background: linear-gradient(110deg, #22d3ee, #75a8ff);
          color: #061526;
          font-weight: 900;
          font-size: 12px;
          cursor: pointer;
        }

        .pm-submit:disabled,
        .pm-product-actions button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .pm-message {
          padding: 13px 15px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
        }

        .pm-message.success {
          color: #8df0c5;
          background: #10352d;
          border: 1px solid #24644e;
        }

        .pm-message.error {
          color: #ffb2bb;
          background: #351b29;
          border: 1px solid #71394b;
        }

        .pm-saved {
          margin-top: 35px;
          padding-top: 22px;
          border-top: 1px solid #263b55;
        }

        .pm-product-list {
          display: grid;
          gap: 10px;
          margin-top: 15px;
        }

        .pm-product {
          padding: 15px;
          border: 1px solid #263b55;
          border-radius: 12px;
          background: #101d30;
        }

        .pm-product-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .pm-product-top strong {
          display: block;
          font-size: 13px;
        }

        .pm-product-top small {
          display: block;
          margin-top: 5px;
          color: #91a8c2;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .pm-status {
          padding: 5px 8px;
          border-radius: 7px;
          background: #123748;
          color: #76e9f5;
          font-size: 9px;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .pm-product p {
          color: #b4c1d5;
          font-size: 12px;
          line-height: 1.6;
          margin: 12px 0;
        }

        .pm-product-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .pm-product-meta span {
          padding: 5px 8px;
          border: 1px solid #2b435e;
          border-radius: 7px;
          color: #a9c7dc;
          font-size: 9px;
        }

        .pm-product-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
          margin-top: 15px;
          padding-top: 13px;
          border-top: 1px solid #263b55;
        }

        .pm-product-actions button {
          flex: 1;
          min-width: 115px;
          padding: 11px 13px;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .pm-edit-button {
          border: 1px solid #247c91;
          background: #123748;
          color: #8cecff;
        }

        .pm-delete-button {
          border: 1px solid #78404c;
          background: #351b29;
          color: #ffb2bb;
        }

        .pm-empty {
          margin-top: 14px;
          padding: 22px;
          text-align: center;
          color: #91a8c2;
          border: 1px dashed #36516c;
          border-radius: 12px;
          font-size: 12px;
        }

        @media (max-width: 480px) {
          .pm-heading h2 {
            font-size: 19px;
          }

          .pm-two-columns {
            grid-template-columns: 1fr;
          }

          .pm-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .pm-actions button {
            width: 100%;
          }

          .pm-product-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .pm-product-actions button {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
}
