"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  websiteUrl: string | null;
  accessUrl: string | null;
  logo: { fileUrl: string; altText: string | null } | null;
  mediaItems: {
    media: {
      fileUrl: string;
      mediaType: string;
      altText: string | null;
    };
  }[];
  seller: {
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
  collection?: FashionCollection;
};

const API = "/api/admin/fashion/collections";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  displayOrder: "0",
  isActive: true,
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
      setError(
        err instanceof Error ? err.message : "একটি সমস্যা হয়েছে।"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setSelectedProducts([]);
  };

  const showMessage = (message: string) => {
    setNotice(message);
    setError("");
  };

  async function requestApi(
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>
  ) {
    const response = await fetch(API, {
      method,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request সম্পন্ন হয়নি।");
    }

    return data;
  }

  async function saveCollection(event: React.FormEvent<HTMLFormElement>) {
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
      setError(
        err instanceof Error ? err.message : "Collection সংরক্ষণ করা যায়নি।"
      );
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
    setSelectedProducts(
      collection.products.map((item) => item.productId)
    );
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
      `"${collection.name}" Collection মুছে ফেলতে চান? এই Collection-এর Product assignment-ও মুছে যাবে। Product নিজে মুছবে না।`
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

  async function saveProductAssignments(collection: FashionCollection) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await requestApi("PATCH", {
        action: "assign-products",
        id: collection.id,
        name: collection.name,
        slug: collection.slug,
        description: collection.description || "",
        displayOrder: collection.displayOrder,
        isActive: collection.isActive,
        productIds: selectedProducts,
      });

      showMessage("Collection-এর Product তালিকা আপডেট হয়েছে।");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Product assignment হয়নি।");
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
    <main className="fashion-admin">
      <header className="topbar">
        <Link href="/creator-room-7f3c/information" className="back-link">
          ← Information
        </Link>
        <span className="top-label">DIMENSION NEXUS / FASHION</span>
      </header>

      <section className="hero">
        <span className="eyebrow">FASHION MARKETPLACE CONTROL</span>
        <h1>Fashion <span>Collections</span></h1>
        <p>
          Create collections, organize Fashion products and control
          the order in which they appear on the public marketplace.
        </p>

        <div className="stats">
          <div>
            <strong>{collections.length}</strong>
            <small>Total Collections</small>
          </div>
          <div>
            <strong>{collections.filter((item) => item.isActive).length}</strong>
            <small>Active Collections</small>
          </div>
          <div>
            <strong>{products.length}</strong>
            <small>Available Products</small>
          </div>
        </div>
      </section>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{editingId ? "EDIT COLLECTION" : "CREATE COLLECTION"}</span>
            <h2>{editingId ? "Update Collection" : "New Fashion Collection"}</h2>
          </div>
          {editingId && (
            <button className="secondary" type="button" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={saveCollection} className="form-grid">
          <label>
            Collection Name
            <input
              required
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Summer Collection"
            />
          </label>

          <label>
            URL Slug
            <input
              maxLength={120}
              value={form.slug}
              onChange={(event) =>
                setForm((current) => ({ ...current, slug: event.target.value }))
              }
              placeholder="summer-collection"
            />
            <small>খালি রাখলে Name থেকে তৈরি হবে।</small>
          </label>

          <label className="full">
            Collection Description
            <textarea
              rows={3}
              maxLength={2000}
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
              value={form.displayOrder}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  displayOrder: event.target.value,
                }))
              }
            />
          </label>

          <label className="check-label">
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

          <div className="product-picker full">
            <div className="picker-heading">
              <div>
                <strong>Assign Fashion Products</strong>
                <small>{selectedProducts.length} selected · Maximum 100</small>
              </div>
            </div>

            <input
              className="search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Fashion products..."
            />

            {loading ? (
              <p className="muted">Loading products...</p>
            ) : filteredProducts.length === 0 ? (
              <p className="muted">কোনো Fashion Product পাওয়া যায়নি।</p>
            ) : (
              <div className="product-options">
                {filteredProducts.map((product) => (
                  <label className="product-option" key={product.id}>
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.id)}
                      disabled={
                        !selectedProducts.includes(product.id) &&
                        selectedProducts.length >= 100
                      }
                      onChange={() => toggleProduct(product.id)}
                    />
                    <span>{product.name}</span>
                    <small>
                      {product.seller?.businessName || "Admin Product"}
                    </small>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button className="primary full" type="submit" disabled={saving}>
            {saving
              ? "Please wait..."
              : editingId
                ? "Save Collection Changes"
                : "Create Fashion Collection"}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COLLECTION DIRECTORY</span>
            <h2>Manage Collections</h2>
            <p>Public Fashion page-এ Collection এই Order অনুযায়ী দেখানো হবে।</p>
          </div>
          <span className="count">{collections.length} Total</span>
        </div>

        {loading ? (
          <div className="empty">Loading Fashion collections...</div>
        ) : collections.length === 0 ? (
          <div className="empty">
            এখনো কোনো Collection তৈরি হয়নি। উপরের Form ব্যবহার করে তৈরি করুন।
          </div>
        ) : (
          <div className="collection-list">
            {collections.map((collection, index) => (
              <article className="collection-card" key={collection.id}>
                <div className="collection-top">
                  <div className="collection-number">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="collection-info">
                    <h3>{collection.name}</h3>
                    <small>/{collection.slug}</small>
                  </div>

                  <span className={`status ${collection.isActive ? "active" : "inactive"}`}>
                    {collection.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>

                {collection.description && (
                  <p className="description">{collection.description}</p>
                )}

                <div className="collection-meta">
                  <span>{collection.products.length} Products</span>
                  <span>Order: {collection.displayOrder}</span>
                </div>

                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={saving || index === 0}
                    onClick={() => void reorderCollections(index, -1)}
                  >
                    ↑ Move Up
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={saving || index === collections.length - 1}
                    onClick={() => void reorderCollections(index, 1)}
                  >
                    ↓ Move Down
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={saving}
                    onClick={() => editCollection(collection)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={saving}
                    onClick={() => void toggleCollection(collection)}
                  >
                    {collection.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={saving}
                    onClick={() => void deleteCollection(collection)}
                  >
                    Delete
                  </button>
                </div>

                <button
                  type="button"
                  className="expand-button"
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
                  <div className="assigned-products">
                    <strong>Assigned Products</strong>

                    {collection.products.length === 0 ? (
                      <p className="muted">এই Collection-এ কোনো Product নেই।</p>
                    ) : (
                      collection.products.map((item, productIndex) => (
                        <div className="assigned-product" key={item.id}>
                          <span>{item.product.name}</span>
                          <div>
                            <button
                              type="button"
                              className="mini"
                              disabled={saving || productIndex === 0}
                              onClick={() =>
                                void reorderProducts(collection, productIndex, -1)
                              }
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="mini"
                              disabled={
                                saving ||
                                productIndex === collection.products.length - 1
                              }
                              onClick={() =>
                                void reorderProducts(collection, productIndex, 1)
                              }
                            >
                              ↓
                            </button>
                          </div>
                 
