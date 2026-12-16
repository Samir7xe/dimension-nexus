
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  currency: string;
  discountPercent: number | null;
  seller?: {
    businessName: string;
    status: string;
    isActive: boolean;
  } | null;
};

type CollectionProduct = {
  id: string;
  productId: string;
  displayOrder: number;
  product: FashionProduct;
};

type FashionCollection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
  products: CollectionProduct[];
};

type ApiResponse = {
  success: boolean;
  message?: string;
  collections?: FashionCollection[];
  fashionProducts?: FashionProduct[];
};

const API = "/api/admin/fashion/collections";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  displayOrder: "0",
  isActive: true,
};

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#f8fafc",
  marginTop: 7,
};

const buttonStyle = {
  padding: "10px 14px",
  borderRadius: 9,
  border: "1px solid #334155",
  background: "#172554",
  color: "#e0f2fe",
  cursor: "pointer",
};

function createSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function formatPrice(
  price: string | number | null | undefined,
  currency: string
): string | null {
  if (price === null || price === undefined || price === "") {
    return null;
  }

  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return null;
  }

  const code = /^[A-Z]{3}$/.test(currency) ? currency : "INR";

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

function ProductPrice({ product }: { product: FashionProduct }) {
  const selling = formatPrice(
    product.sellingPrice,
    product.currency
  );
  const original = formatPrice(
    product.originalPrice,
    product.currency
  );

  if (!selling && !original) {
    return (
      <small style={{ color: "#64748b", display: "block", marginTop: 4 }}>
        Price not set
      </small>
    );
  }

  return (
    <span
      style={{
        display: "flex",
        alignItems: "center",
        gap: 7,
        flexWrap: "wrap",
        marginTop: 5,
      }}
    >
      {selling && (
        <strong style={{ color: "#67e8f9", fontSize: 12 }}>
          {selling}
        </strong>
      )}

      {original && original !== selling && (
        <del style={{ color: "#94a3b8", fontSize: 11 }}>
          {original}
        </del>
      )}

      {product.discountPercent !== null &&
        product.discountPercent > 0 && (
          <small
            style={{
              color: "#6ee7b7",
              fontSize: 10,
              fontWeight: 800,
            }}
          >
            {product.discountPercent}% OFF
          </small>
        )}
    </span>
  );
}

export default function FashionManagementPage() {
  const [collections, setCollections] = useState<FashionCollection[]>([]);
  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [expandedCollection, setExpandedCollection] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Fashion data load করা যায়নি।");
      }

      setCollections(data.collections || []);
      setProducts(data.fashionProducts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "একটি সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setSelectedProducts([]);
  }

  function showMessage(message: string) {
    setNotice(message);
    setError("");
  }

  async function requestApi(
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>
  ) {
    const response = await fetch(API, {
      method,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request সম্পন্ন হয়নি।");
    }

    return data;
  }

  async function saveCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      slug: createSlug(form.slug || form.name),
      description: form.description.trim(),
      displayOrder: Number(form.displayOrder),
      isActive: form.isActive,
      productIds: selectedProducts,
    };

    try {
      if (editingId) {
        await requestApi("PATCH", {
          action: "update",
          id: editingId,
          ...payload,
        });
        showMessage("Collection সফলভাবে আপডেট হয়েছে।");
      } else {
        await requestApi("POST", payload);
        showMessage("নতুন Collection তৈরি হয়েছে।");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Collection সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  function editCollection(collection: FashionCollection) {
    setEditingId(collection.id);
    setForm({
      name: collection.name,
      slug: collection.slug,
      description: collection.description || "",
      displayOrder: String(collection.displayOrder),
      isActive: collection.isActive,
    });
    setSelectedProducts(collection.products.map((item) => item.productId));
    setExpandedCollection(collection.id);
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleCollection(collection: FashionCollection) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await requestApi("PATCH", {
        action: "toggle-active",
        id: collection.id,
        isActive: !collection.isActive,
      });

      showMessage(
        collection.isActive
          ? "Collection Inactive করা হয়েছে।"
          : "Collection Active করা হয়েছে।"
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status পরিবর্তন হয়নি।");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCollection(collection: FashionCollection) {
    const confirmed = window.confirm(
      `"${collection.name}" Collection মুছে ফেলতে চান? Product নিজে মুছবে না।`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await requestApi("DELETE", { id: collection.id });
      showMessage("Collection মুছে ফেলা হয়েছে।");

      if (editingId === collection.id) resetForm();

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Collection মুছতে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  async function reorderCollections(index: number, direction: -1 | 1) {
    const next = [...collections];
    const target = index + direction;

    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];

    setSaving(true);
    setError("");

    try {
      await requestApi("PATCH", {
        action: "reorder-collections",
        collectionIds: next.map((item) => item.id),
      });

      await loadData();
      showMessage("Collection order পরিবর্তন হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order পরিবর্তন হয়নি।");
    } finally {
      setSaving(false);
    }
  }

  async function reorderProducts(
    collection: FashionCollection,
    index: number,
    direction: -1 | 1
  ) {
    const next = [...collection.products];
    const target = index + direction;

    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];

    setSaving(true);
    setError("");

    try {
      await requestApi("PATCH", {
        action: "reorder-products",
        id: collection.id,
        productIds: next.map((item) => item.productId),
      });

      await loadData();
      showMessage("Product order পরিবর্তন হয়েছে।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Product order পরিবর্তন হয়নি।");
    } finally {
      setSaving(false);
    }
  }

  function toggleProduct(productId: string) {
    setSelectedProducts((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : current.length >= 100
          ? current
          : [...current, productId]
    );
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#07111f",
        color: "#e2e8f0",
        padding: "20px 14px 110px",
      }}
    >
      <div style={{ maxWidth: 1050, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 28,
          }}
        >
          <Link
            href="/creator-room-7f3c/information"
            style={{ color: "#67e8f9", textDecoration: "none" }}
          >
            ← Information
          </Link>
          <span style={{ color: "#94a3b8", fontSize: 12 }}>
            DIMENSION NEXUS / FASHION
          </span>
        </header>

        <section
          style={{
            padding: 24,
            borderRadius: 18,
            border: "1px solid #164e63",
            background: "linear-gradient(135deg,#10243a,#0b1728)",
            marginBottom: 22,
          }}
        >
          <p style={{ color: "#67e8f9", fontSize: 12, letterSpacing: 2 }}>
            FASHION MARKETPLACE CONTROL
          </p>
          <h1 style={{ fontSize: 30, margin: "8px 0" }}>
            Fashion Collections
          </h1>
          <p style={{ color: "#94a3b8", lineHeight: 1.6 }}>
            Create collections, organize Fashion products and control their
            public marketplace order.
          </p>

          <Link
            href="/creator-room-7f3c/information/fashion/color-gallery"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginTop: 20,
              padding: "16px",
              borderRadius: 12,
              border: "1px solid #0e7490",
              background: "#082f49",
              color: "#cffafe",
              textDecoration: "none",
            }}
          >
            <span>
              <strong style={{ display: "block", fontSize: 16 }}>
                Fashion Color Gallery
              </strong>
              <small style={{ color: "#a5f3fc" }}>
                Product-এর অতিরিক্ত ছবি যোগ ও সাজান
              </small>
            </span>
            <strong>Manage Gallery →</strong>
          </Link>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))",
              gap: 12,
              marginTop: 22,
            }}
          >
            {[
              ["Total Collections", collections.length],
              ["Active Collections", collections.filter((item) => item.isActive).length],
              ["Available Products", products.length],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                style={{
                  background: "#0b1728",
                  padding: 15,
                  borderRadius: 12,
                  border: "1px solid #26384d",
                }}
              >
                <strong style={{ display: "block", fontSize: 25 }}>
                  {value}
                </strong>
                <small style={{ color: "#94a3b8" }}>{label}</small>
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            style={{
              padding: 13,
              borderRadius: 10,
              background: "#451a1a",
              color: "#fecaca",
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            style={{
              padding: 13,
              borderRadius: 10,
              background: "#123b32",
              color: "#a7f3d0",
              marginBottom: 14,
            }}
          >
            {notice}
          </div>
        )}

        <section
          style={{
            padding: 20,
            borderRadius: 16,
            border: "1px solid #26384d",
            background: "#0d1b2b",
            marginBottom: 25,
          }}
        >
          <h2 style={{ fontSize: 21, marginTop: 0 }}>
            {editingId ? "Update Collection" : "Create Fashion Collection"}
          </h2>

          <form
            onSubmit={saveCollection}
            style={{ display: "grid", gap: 15 }}
          >
            <label>
              Collection Name
              <input
                required
                maxLength={100}
                style={inputStyle}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="Summer Collection"
              />
            </label>

            <label>
              URL Slug
              <input
                maxLength={120}
                style={inputStyle}
                value={form.slug}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    slug: event.target.value,
                  }))
                }
                placeholder="summer-collection"
              />
              <small style={{ color: "#94a3b8" }}>
                খালি রাখলে Name থেকে তৈরি হবে।
              </small>
            </label>

            <label>
              Collection Description
              <textarea
                rows={3}
                maxLength={2000}
                style={inputStyle}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Short collection introduction..."
              />
            </label>

            <label>
              Display Order
              <input
                type="number"
                min="0"
                max="100000"
                style={inputStyle}
                value={form.displayOrder}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    displayOrder: event.target.value,
                  }))
                }
              />
            </label>

            <label style={{ display: "flex", gap: 9, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    isActive: event.target.checked,
                  }))
                }
              />
              Collection Active
            </label>

            <div>
              <strong>Assign Fashion Products</strong>
              <p style={{ color: "#94a3b8", fontSize: 13 }}>
                {selectedProducts.length} selected · Maximum 100
              </p>

              <input
                style={inputStyle}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search Fashion products..."
              />

              {loading ? (
                <p>Loading products...</p>
              ) : filteredProducts.length === 0 ? (
                <p style={{ color: "#94a3b8" }}>
                  কোনো Fashion Product পাওয়া যায়নি।
                </p>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gap: 9,
                    marginTop: 12,
                    maxHeight: 300,
                    overflowY: "auto",
                  }}
                >
                  {filteredProducts.map((product) => (
                    <label
                      key={product.id}
                      style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        padding: 12,
                        border: "1px solid #26384d",
                        borderRadius: 10,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedProducts.includes(product.id)}
                        disabled={
                          !selectedProducts.includes(product.id) &&
                          selectedProducts.length >= 100
                        }
                        onChange={() => toggleProduct(product.id)}
                      />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: "block" }}>
                          {product.name}
                        </strong>
                        <ProductPrice product={product} />
                      </span>
                      <small style={{ color: "#94a3b8", textAlign: "right" }}>
                        {product.seller?.businessName || "Admin Product"}
                      </small>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  ...buttonStyle,
                  background: "#0891b2",
                  borderColor: "#0891b2",
                  color: "#fff",
                  flex: 1,
                }}
              >
                {saving
                  ? "Please wait..."
                  : editingId
                    ? "Save Collection Changes"
                    : "Create Fashion Collection"}
              </button>

              {editingId && (
                <button
                  type="button"
                  style={buttonStyle}
                  onClick={resetForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <h2 style={{ fontSize: 22 }}>Manage Collections</h2>
          <p style={{ color: "#94a3b8" }}>
            Public Fashion page-এ Collection এই Order অনুযায়ী দেখানো হবে।
          </p>

          {loading ? (
            <p>Loading Fashion collections...</p>
          ) : collections.length === 0 ? (
            <div
              style={{
                padding: 20,
                border: "1px solid #26384d",
                borderRadius: 12,
              }}
            >
              এখনো কোনো Collection তৈরি হয়নি।
            </div>
          ) : (
            <div style={{ display: "grid", gap: 15 }}>
              {collections.map((collection, index) => (
                <article
                  key={collection.id}
                  style={{
                    padding: 17,
                    borderRadius: 14,
                    border: "1px solid #26384d",
                    background: "#0d1b2b",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong style={{ color: "#67e8f9" }}>
                      {String(index + 1).padStart(2, "0")}
                    </strong>

                    <div style={{ flex: 1, minWidth: 130 }}>
                      <h3 style={{ margin: 0 }}>{collection.name}</h3>
                      <small style={{ color: "#94a3b8" }}>
                        /{collection.slug}
                      </small>
                    </div>

                    <span
                      style={{
                        color: collection.isActive ? "#6ee7b7" : "#fca5a5",
                        fontSize: 12,
                      }}
                    >
                      {collection.isActive ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>

                  {collection.description && (
                    <p style={{ color: "#94a3b8", lineHeight: 1.5 }}>
                      {collection.description}
                    </p>
                  )}

                  <p style={{ color: "#94a3b8", fontSize: 13 }}>
                    {collection.products.length} Products · Order:{" "}
                    {collection.displayOrder}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="button"
                      style={buttonStyle}
                      disabled={saving || index === 0}
                      onClick={() => void reorderCollections(index, -1)}
                    >
                      ↑ Move Up
                    </button>

                    <button
                      type="button"
                      style={buttonStyle}
                      disabled={saving || index === collections.length - 1}
                      onClick={() => void reorderCollections(index, 1)}
                    >
                      ↓ Move Down
                    </button>

                    <button
                      type="button"
                      style={buttonStyle}
                      disabled={saving}
                      onClick={() => editCollection(collection)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      style={buttonStyle}
                      disabled={saving}
                      onClick={() => void toggleCollection(collection)}
                    >
                      {collection.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      style={{
                        ...buttonStyle,
                        background: "#7f1d1d",
                        borderColor: "#991b1b",
                      }}
                      disabled={saving}
                      onClick={() => void deleteCollection(collection)}
                    >
                      Delete
                    </button>
                  </div>

                  <button
                    type="button"
                    style={{
                      ...buttonStyle,
                      width: "100%",
                      marginTop: 12,
                    }}
                    onClick={() =>
                      setExpandedCollection((current) =>
                        current === collection.id ? null : collection.id
                      )
                    }
                  >
                    {expandedCollection === collection.id
                      ? "Hide Product Management ↑"
                      : "Manage Products ↓"}
                  </button>

                  {expandedCollection === collection.id && (
                    <div
                      style={{
                        marginTop: 15,
                        paddingTop: 14,
                        borderTop: "1px solid #26384d",
                      }}
                    >
                      <strong>Assigned Products</strong>

                      {collection.products.length === 0 ? (
                        <p style={{ color: "#94a3b8" }}>
                          এই Collection-এ কোনো Product নেই।
                        </p>
                      ) : (
                        <div style={{ display: "grid", gap: 9, marginTop: 10 }}>
                          {collection.products.map((item, productIndex) => (
                            <div
                              key={item.id}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 10,
                                alignItems: "center",
                                padding: 10,
                                borderRadius: 9,
                                background: "#07111f",
                              }}
                            >
                              <span style={{ flex: 1, minWidth: 0 }}>
                                <strong style={{ display: "block" }}>
                                  {item.product.name}
                                </strong>
                                <ProductPrice product={item.product} />
                              </span>

                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  style={buttonStyle}
                                  disabled={saving || productIndex === 0}
                                  onClick={() =>
                                    void reorderProducts(
                                      collection,
                                      productIndex,
                                      -1
                                    )
                                  }
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  style={buttonStyle}
                                  disabled={
                                    saving ||
                                    productIndex === collection.products.length - 1
                                  }
                                  onClick={() =>
                                    void reorderProducts(
                                      collection,
                                      productIndex,
                                      1
                                    )
                                  }
                                >
                                  ↓
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        style={{
                          ...buttonStyle,
                          width: "100%",
                          marginTop: 12,
                          background: "#0e7490",
                        }}
                        disabled={saving}
                        onClick={() => {
                          setEditingId(collection.id);
                          setSelectedProducts(
                            collection.products.map((item) => item.productId)
                          );
                          setSearch("");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        Edit Product Assignment
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
