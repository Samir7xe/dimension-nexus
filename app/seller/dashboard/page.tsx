
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Subcategory = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  subcategories: Subcategory[];
};

type Product = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  publishStatus: string;
  isVisible: boolean;
  isVerified: boolean;
  createdAt: string;
  category?: { id: string; name: string } | null;
  subcategory?: { id: string; name: string } | null;
};

type ProductDetails = Product & {
  description: string | null;
  shortDescription: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  websiteUrl: string | null;
  accessUrl: string | null;
  developerName: string | null;
  developerUrl: string | null;
  documentationUrl: string | null;
  supportUrl: string | null;
  pricingModel: string | null;
  licenseType: string | null;
};

type SellerData = {
  user: { id: string; name: string | null; email: string };
  sellerProfile: {
    id: string;
    sellerName: string;
    businessName: string;
    email: string;
    status: string;
    isActive: boolean;
    isVerified: boolean;
    approvedAt: string | null;
    suspendedAt: string | null;
    _count: { products: number };
  } | null;
  application: {
    id: string;
    businessName: string;
    status: string;
    adminNote: string | null;
    submittedAt: string;
    reviewedAt: string | null;
  } | null;
};

const types = [
  ["ANDROID_APK", "Android APK"],
  ["PLAY_STORE_APP", "Play Store App"],
  ["WEBSITE", "Website"],
  ["WEB_APP", "Web App"],
  ["ONLINE_TOOL", "Online Tool"],
  ["DIGITAL_PRODUCT", "Digital Product"],
];

const statusLabels: Record<string, string> = {
  PENDING: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  SUSPENDED: "Suspended",
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

function labelType(value: string) {
  return types.find(([key]) => key === value)?.[1] || value;
}

function canSellerManage(product: Product) {
  return (
    product.publishStatus === "draft" &&
    product.status === "draft" &&
    !product.isVisible
  );
}

export default function SellerDashboardPage() {
  const router = useRouter();

  const [data, setData] = useState<SellerData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [type, setType] = useState("DIGITAL_PRODUCT");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [accessUrl, setAccessUrl] = useState("");
  const [developerName, setDeveloperName] = useState("");
  const [developerUrl, setDeveloperUrl] = useState("");
  const [documentationUrl, setDocumentationUrl] = useState("");
  const [supportUrl, setSupportUrl] = useState("");
  const [pricingModel, setPricingModel] = useState("FREE");
  const [licenseType, setLicenseType] = useState("");

  const approved =
    data?.sellerProfile?.status === "APPROVED" &&
    data.sellerProfile.isActive;

  const selectedCategory = categories.find(
    (category) => category.id === categoryId
  );

  const availableSubcategories =
    selectedCategory?.subcategories || [];

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);

    try {
      const response = await fetch("/api/seller/categories", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load categories.");
      }

      setCategories(
        Array.isArray(result.categories) ? result.categories : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load categories."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);

    try {
      const response = await fetch("/api/seller/products", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load products.");
      }

      setProducts(Array.isArray(result.products) ? result.products : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load products."
      );
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/seller/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      if (!response.ok || !result.success || !result.user) {
        throw new Error(result.message || "Could not load your dashboard.");
      }

      const nextData: SellerData = {
        user: result.user,
        sellerProfile: result.sellerProfile || null,
        application: result.application || null,
      };

      setData(nextData);

      if (
        nextData.sellerProfile?.status === "APPROVED" &&
        nextData.sellerProfile.isActive
      ) {
        await Promise.all([loadProducts(), loadCategories()]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router, loadProducts, loadCategories]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  function resetForm() {
    setName("");
    setSlug("");
    setSlugEdited(false);
    setType("DIGITAL_PRODUCT");
    setCategoryId("");
    setSubcategoryId("");
    setShortDescription("");
    setDescription("");
    setWebsiteUrl("");
    setAccessUrl("");
    setDeveloperName("");
    setDeveloperUrl("");
    setDocumentationUrl("");
    setSupportUrl("");
    setPricingModel("FREE");
    setLicenseType("");
    setEditingId(null);
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
    setError("");
  }

  async function handleEdit(productId: string) {
    if (submitting) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/seller/products/${encodeURIComponent(productId)}`,
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );
      const result = await response.json();

      if (!response.ok || !result.success || !result.product) {
        throw new Error(result.message || "Could not load product details.");
      }

      const product: ProductDetails = result.product;

      if (!canSellerManage(product)) {
        throw new Error("This product is now managed by Admin.");
      }

      setEditingId(product.id);
      setName(product.name || "");
      setSlug(product.slug || "");
      setSlugEdited(true);
      setType(product.type || "DIGITAL_PRODUCT");
      setCategoryId(product.categoryId || "");
      setSubcategoryId(product.subcategoryId || "");
      setShortDescription(product.shortDescription || "");
      setDescription(product.description || "");
      setWebsiteUrl(product.websiteUrl || "");
      setAccessUrl(product.accessUrl || "");
      setDeveloperName(product.developerName || "");
      setDeveloperUrl(product.developerUrl || "");
      setDocumentationUrl(product.documentationUrl || "");
      setSupportUrl(product.supportUrl || "");
      setPricingModel(product.pricingModel || "FREE");
      setLicenseType(product.licenseType || "");
      setShowForm(true);

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open product editor."
      );
    }
  }

  async function handleArchive(product: Product) {
    if (archivingId) return;

    const confirmed = window.confirm(
      `Archive "${product.name}"? This action cannot be undone from the Seller Dashboard.`
    );

    if (!confirmed) return;

    setArchivingId(product.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/seller/products/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "archive" }),
        }
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not archive product.");
      }

      setSuccess(result.message || "Product archived successfully.");
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not archive product."
      );
    } finally {
      setArchivingId(null);
    }
  }

  async function handleProductSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name,
        slug,
        type,
        categoryId,
        subcategoryId,
        shortDescription,
        description,
        websiteUrl,
        accessUrl,
        developerName,
        developerUrl,
        documentationUrl,
        supportUrl,
        pricingModel,
        licenseType,
      };

      const response = await fetch(
        editingId
          ? `/api/seller/products/${encodeURIComponent(editingId)}`
          : "/api/seller/products",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editingId
              ? { ...payload, action: "update" }
              : payload
          ),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Product submission failed.");
      }

      setSuccess(
        result.message ||
          (editingId ? "Product updated." : "Product submitted.")
      );

      closeForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      router.replace("/sell");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className="loading">
        <div className="loader" />
        <p>Loading Seller Dashboard...</p>
        <style jsx>{styles}</style>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="loading">
        <div className="notice error">
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>
          <button onClick={() => void loadDashboard()}>Try Again</button>
          <Link href="/sell">Back to Seller Registration</Link>
        </div>
        <style jsx>{styles}</style>
      </main>
    );
  }

  if (!data) return null;

  const profile = data.sellerProfile;
  const application = data.application;
  const status = profile?.status || application?.status || "PENDING";
  const productCount = profile?._count.products ?? products.length;

  return (
    <main className="page">
      <header className="header">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>

        <button
          className="logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Signing out..." : "Sign Out"}
        </button>
      </header>

      <section className="welcome">
        <span className="eyebrow">SELLER CONTROL CENTER</span>
        <h1>
          Welcome back, <span>{data.user.name || "Seller"}</span>
        </h1>
        <p>Manage your seller account and marketplace products.</p>
      </section>

      {error && <div className="notice error" role="alert">{error}</div>}
      {success && <div className="notice success" role="status">{success}</div>}

      <section className="account">
        <div className="avatar">
          {(data.user.name || data.user.email).charAt(0).toUpperCase()}
        </div>
        <div className="account-info">
          <strong>{data.user.name || "Seller Account"}</strong>
          <span>{data.user.email}</span>
          <small>Google Account Connected</small>
        </div>
        <span className="connected">Connected</span>
      </section>

      <section className="stats">
        <article className="stat">
          <span>APPLICATION STATUS</span>
          <strong>{statusLabels[status] || status}</strong>
        </article>
        <article className="stat">
          <span>YOUR PRODUCTS</span>
          <strong>{productCount}</strong>
        </article>
        <article className="stat">
          <span>SELLER VERIFICATION</span>
          <strong>{profile?.isVerified ? "Verified" : "Not Verified"}</strong>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">ACCOUNT OVERVIEW</span>
            <h2>Seller Application</h2>
          </div>
          <span className={`pill ${status.toLowerCase()}`}>
            {statusLabels[status] || status}
          </span>
        </div>

        {application ? (
          <>
            <div className="detail">
              <span>Business Name</span>
              <strong>{application.businessName}</strong>
            </div>
            <div className="detail">
              <span>Submitted On</span>
              <strong>{new Date(application.submittedAt).toLocaleDateString()}</strong>
            </div>
            {application.reviewedAt && (
              <div className="detail">
                <span>Reviewed On</span>
                <strong>{new Date(application.reviewedAt).toLocaleDateString()}</strong>
              </div>
            )}
            {application.adminNote && (
              <div className="admin-note">
                <strong>Admin Review Note</strong>
                <p>{application.adminNote}</p>
              </div>
            )}
          </>
        ) : profile ? (
          <>
            <div className="detail">
              <span>Business Name</span>
              <strong>{profile.businessName}</strong>
            </div>
            <div className="detail">
              <span>Seller Name</span>
              <strong>{profile.sellerName}</strong>
            </div>
          </>
        ) : (
          <div className="empty">
            <h3>No application found</h3>
            <p>You have not submitted a seller application yet.</p>
            <Link href="/sell" className="primary">Apply as a Seller</Link>
          </div>
        )}
      </section>

      {profile && (
        <section className="panel">
          <span className="eyebrow">SELLER PROFILE</span>
          <h2>{profile.businessName}</h2>
          <div className="detail">
            <span>Account Status</span>
            <strong>{profile.isActive ? "Active" : "Inactive"}</strong>
          </div>
          <div className="detail">
            <span>Marketplace Access</span>
            <strong>{approved ? "Enabled" : "Not Available"}</strong>
          </div>
          {profile.suspendedAt && (
            <div className="admin-note">
              <strong>Account Suspended</strong>
              <p>Your seller account is currently suspended. Please contact Dimension Nexus support.</p>
            </div>
          )}
        </section>
      )}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">PRODUCT MANAGEMENT</span>
            <h2>Your Products</h2>
            <p className="muted">
              Products remain Draft until Admin review and publication.
            </p>
          </div>

          {approved && (
            <button
              className="primary"
              onClick={() => {
                if (showForm) {
                  closeForm();
                } else {
                  resetForm();
                  setError("");
                  setSuccess("");
                  setShowForm(true);
                }
              }}
            >
              {showForm ? "Close Form" : "+ Add Product"}
            </button>
          )}
        </div>

        {!approved ? (
          <div className="empty">
            Product submission becomes available after your seller application is approved and your account is active.
          </div>
        ) : (
          <>
            {showForm && (
              <form className="product-form" onSubmit={handleProductSubmit}>
                <div className="form-title">
                  <h3>{editingId ? "Edit Product" : "Submit a New Product"}</h3>
                  {editingId && <span className="pill">Draft Editing</span>}
                </div>

                <label>
                  Product Name *
                  <input
                    required
                    maxLength={120}
                    value={name}
                    onChange={(event) => {
                      const value = event.target.value;
                      setName(value);
                      if (!slugEdited) setSlug(makeSlug(value));
                    }}
                    placeholder="Enter product name"
                  />
                </label>

                <label>
                  Product URL Slug *
                  <input
                    required
                    maxLength={140}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    value={slug}
                    onChange={(event) => {
                      setSlug(event.target.value.toLowerCase());
                      setSlugEdited(true);
                    }}
                    placeholder="product-url-slug"
                  />
                </label>

                <label>
                  Product Type *
                  <select value={type} onChange={(event) => setType(event.target.value)}>
                    {types.map(([value, label]) => (
                      <option value={value} key={value}>{label}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Category
                  <select
                    value={categoryId}
                    disabled={categoriesLoading}
                    onChange={(event) => {
                      setCategoryId(event.target.value);
                      setSubcategoryId("");
                    }}
                  >
                    <option value="">
                      {categoriesLoading ? "Loading categories..." : "Select Category"}
                    </option>
                    {categories.map((category) => (
                      <option value={category.id} key={category.id}>{category.name}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Subcategory
                  <select
                    value={subcategoryId}
                    disabled={!categoryId}
                    onChange={(event) => setSubcategoryId(event.target.value)}
                  >
                    <option value="">
                      {categoryId
                        ? availableSubcategories.length
                          ? "Select Subcategory"
                          : "No subcategories available"
                        : "Select a category first"}
                    </option>
                    {availableSubcategories.map((subcategory) => (
                      <option value={subcategory.id} key={subcategory.id}>
                        {subcategory.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Short Description
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={shortDescription}
                    onChange={(event) => setShortDescription(event.target.value)}
                    placeholder="Brief product summary"
                  />
                </label>

                <label>
                  Full Description
                  <textarea
                    rows={5}
                    maxLength={20000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe your product"
                  />
                </label>

                {type === "WEBSITE" && (
                  <label>
                    Website URL *
                    <input
                      required
                      type="url"
                      value={websiteUrl}
                      onChange={(event) => setWebsiteUrl(event.target.value)}
                      placeholder="https://example.com"
                    />
                  </label>
                )}

                {["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) && (
                  <label>
                    Product Access URL *
                    <input
                      required
                      type="url"
                      value={accessUrl}
                      onChange={(event) => setAccessUrl(event.target.value)}
                      placeholder="https://example.com"
                    />
                  </label>
                )}

                {type === "ANDROID_APK" && (
                  <p className="hint">
                    APK file and download configuration will be handled through the Admin review and media workflow.
                  </p>
                )}

                {type === "PLAY_STORE_APP" && (
                  <p className="hint">
                    Play Store link and download configuration will be reviewed by Admin.
                  </p>
                )}

                <label>
                  Developer / Creator Name
                  <input
                    maxLength={150}
                    value={developerName}
                    onChange={(event) => setDeveloperName(event.target.value)}
                  />
                </label>

                <label>
                  Developer Website
                  <input
                    type="url"
                    value={developerUrl}
                    onChange={(event) => setDeveloperUrl(event.target.value)}
                    placeholder="https://example.com"
                  />
                </label>

                <label>
                  Documentation URL
                  <input
                    type="url"
                    value={documentationUrl}
                    onChange={(event) => setDocumentationUrl(event.target.value)}
                  />
                </label>

                <label>
                  Support URL
                  <input
                    type="url"
                    value={supportUrl}
                    onChange={(event) => setSupportUrl(event.target.value)}
                  />
                </label>

                <label>
                  Pricing Model
                  <select value={pricingModel} onChange={(event) => setPricingModel(event.target.value)}>
                    <option value="FREE">Free</option>
                    <option value="FREEMIUM">Freemium</option>
                    <option value="PAID">Paid</option>
                    <option value="SUBSCRIPTION">Subscription</option>
                    <option value="ONE_TIME">One-time Purchase</option>
                  </select>
                </label>

                <label>
                  License Type
                  <input
                    maxLength={100}
                    value={licenseType}
                    onChange={(event) => setLicenseType(event.target.value)}
                    placeholder="e.g. Proprietary, MIT"
                  />
                </label>

                <div className="form-actions">
                  <button type="button" className="secondary" onClick={closeForm}>
                    Cancel
                  </button>
                  <button type="submit" className="primary" disabled={submitting}>
                    {submitting
                      ? "Saving..."
                      : editingId
                        ? "Save Changes"
                        : "Submit Product for Review"}
                  </button>
                </div>

                <p className="hint full">
                  {editingId
                    ? "Only editable Draft details are changed. Admin moderation settings remain protected."
                    : "Product will be saved as Draft. Only Admin can approve and publish it."}
                </p>
              </form>
            )}

            <div className="product-list">
              {productsLoading ? (
                <p className="muted">Loading your products...</p>
              ) : products.length === 0 ? (
                <div className="empty">
                  <h3>No products submitted yet</h3>
                  <p>Use Add Product to submit your first product for Admin review.</p>
                </div>
              ) : (
                products.map((product) => {
                  const manageable = canSellerManage(product);

                  return (
                    <article className="product-item" key={product.id}>
                      <div className="product-info">
                        <strong>{product.name}</strong>
                        <span>{labelType(product.type)} · /{product.slug}</span>

                        {product.category && (
                          <small>
                            Category: {product.category.name}
                            {product.subcategory ? ` / ${product.subcategory.name}` : ""}
                          </small>
                        )}

                        <small>
                          {new Date(product.createdAt).toLocaleDateString()}
                        </small>

                        {product.isVerified && <small className="verified">Admin Verified</small>}
                      </div>

                      <div className="product-actions">
                        <div className="product-status">
                          <span className={`pill ${product.publishStatus}`}>
                            {product.publishStatus}
                          </span>
                          <small>{product.isVisible ? "Visible" : "Hidden"}</small>
                        </div>

                        {manageable ? (
                          <div className="action-buttons">
                            <button
                              className="secondary small-button"
                              onClick={() => void handleEdit(product.id)}
                              disabled={!!archivingId || submitting}
                            >
                              Edit
                            </button>
                            <button
                              className="archive-button"
                              onClick={() => void handleArchive(product)}
                              disabled={!!archivingId}
                            >
                              {archivingId === product.id ? "Archiving..." : "Archive"}
                            </button>
                          </div>
                        ) : (
                          <small className="admin-managed">
                            Managed by Admin
                          </small>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            <button
              className="secondary refresh"
              onClick={() => void loadProducts()}
              disabled={productsLoading}
            >
              Refresh Products
            </button>
          </>
        )}
      </section>

      <footer className="footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Seller Control Center</span>
      </footer>

      <style jsx>{styles}</style>
    </main>
  );
}

const styles = `
  .page {
    min-height: 100vh;
    padding: 0 18px 45px;
    color: #f0fbfa;
    background: radial-gradient(ellipse at 85% 10%, rgba(20,160,170,.12), transparent 35%), #04131b;
  }
  .header {
    max-width: 1100px; min-height: 72px; margin: auto;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid rgba(169,220,220,.14);
  }
  .brand { color: inherit; text-decoration: none; font-size: 13px; font-weight: 900; letter-spacing: 1px; }
  .brand span { color: #38dff5; }
  button, input, textarea, select { font: inherit; }
  button { cursor: pointer; }
  button:disabled { opacity: .55; cursor: not-allowed; }
  .logout, .secondary {
    border: 1px solid rgba(56,223,245,.3); border-radius: 25px;
    padding: 10px 17px; color: #8ce9f1; background: rgba(56,223,245,.06);
    font-size: 12px;
  }
  .welcome { max-width: 1100px; margin: 48px auto 28px; }
  .eyebrow { color: #53dbe5; font-size: 9px; font-weight: 800; letter-spacing: 1.8px; }
  .welcome h1 { margin: 13px 0 9px; font-size: clamp(26px,5vw,42px); font-weight: 800; }
  .welcome h1 span { color: #38dff5; }
  .welcome p, .muted { color: #9bb4b9; font-size: 13px; line-height: 1.8; }
  .account, .panel, .stat {
    border: 1px solid rgba(169,220,220,.14); border-radius: 16px;
    background: linear-gradient(145deg,#0a2631,#071d27);
  }
  .account {
    max-width: 1100px; margin: 0 auto 18px; padding: 20px;
    display: flex; align-items: center; gap: 14px;
  }
  .avatar {
    width: 46px; height: 46px; flex-shrink: 0; display: grid; place-items: center;
    border-radius: 50%; color: #04131b; background: linear-gradient(135deg,#38dff5,#4ce3a0);
    font-size: 19px; font-weight: 900;
  }
  .account-info { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .account-info strong { font-size: 14px; }
  .account-info span { color: #a6c4c8; font-size: 12px; overflow-wrap: anywhere; }
  .account-info small { color: #4ce3a0; font-size: 10px; }
  .connected { margin-left: auto; color: #4ce3a0; font-size: 10px; white-space: nowrap; }
  .stats {
    max-width: 1100px; margin: 0 auto 18px;
    display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 14px;
  }
  .stat { min-width: 0; padding: 19px; }
  .stat span { display: block; margin-bottom: 12px; color: #91afb5; font-size: 9px; letter-spacing: 1px; }
  .stat strong { font-size: clamp(14px,2vw,19px); overflow-wrap: anywhere; }
  .panel { max-width: 1100px; margin: 0 auto 18px; padding: 24px; }
  .panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 20px; }
  .panel h2 { margin: 9px 0 15px; font-size: 21px; }
  .panel-heading h2 { margin-bottom: 5px; }
  .panel-heading p { margin: 0; }
  .pill {
    display: inline-block; padding: 7px 11px; border-radius: 30px;
    color: #f5c66a; background: rgba(245,198,106,.1);
    font-size: 10px; white-space: nowrap; text-transform: capitalize;
  }
  .pill.approved, .pill.published { color: #4ce3a0; background: rgba(76,227,160,.1); }
  .pill.rejected, .pill.suspended, .pill.archived { color: #ff8585; background: rgba(255,133,133,.1); }
  .detail {
    min-height: 48px; display: flex; justify-content: space-between; align-items: center;
    gap: 15px; border-bottom: 1px solid rgba(169,220,220,.09); font-size: 12px;
  }
  .detail span { color: #91afb5; }
  .detail strong { text-align: right; overflow-wrap: anywhere; }
  .admin-note, .hint {
    margin-top: 15px; padding: 14px; border-left: 3px solid #38dff5;
    border-radius: 8px; color: #b6ced1; background: rgba(56,223,245,.06);
    font-size: 12px; line-height: 1.7;
  }
  .admin-note p { margin-bottom: 0; overflow-wrap: anywhere; }
  .empty { padding: 20px 0; color: #a6c4c8; text-align: center; font-size: 13px; line-height: 1.7; }
  .empty h3 { color: #e5fafa; }
  .primary {
    display: inline-block; padding: 12px 18px; border: 0; border-radius: 25px;
    color: #04131b; background: #38dff5; font-size: 12px; font-weight: 800;
  }
  .product-form {
    display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 15px;
    margin: 20px 0 26px; padding: 18px; border: 1px solid rgba(56,223,245,.16);
    border-radius: 13px; background: rgba(0,0,0,.12);
  }
  .form-title { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .form-title h3 { margin: 0; font-size: 16px; }
  .product-form label { display: flex; flex-direction: column; gap: 7px; color: #b8d1d4; font-size: 11px; }
  .product-form input, .product-form textarea, .product-form select {
    width: 100%; min-width: 0; padding: 12px; border: 1px solid rgba(169,220,220,.18);
    border-radius: 9px; outline: none; color: #efffff; background: #061a23; font-size: 12px;
  }
  .product-form input:focus, .product-form textarea:focus, .product-form select:focus { border-color: #38dff5; }
  .product-form textarea { resize: vertical; }
  .product-form option { background: #061a23; }
  .form-actions { grid-column: 1 / -1; display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
  .hint { grid-column: 1 / -1; margin: 0; }
  .product-list { display: grid; gap: 10px; }
  .product-item {
    display: flex; align-items: center; justify-content: space-between; gap: 15px;
    padding: 15px; border: 1px solid rgba(169,220,220,.12); border-radius: 11px;
    background: rgba(0,0,0,.12);
  }
  .product-info { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .product-info strong { font-size: 13px; overflow-wrap: anywhere; }
  .product-info span, .product-info small, .product-status small { color: #91afb5; font-size: 10px; overflow-wrap: anywhere; }
  .product-status { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
  .product-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 9px; }
  .action-buttons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 7px; }
  .small-button, .archive-button { padding: 7px 12px; font-size: 10px; }
  .archive-button {
    border: 1px solid rgba(255,133,133,.3); border-radius: 25px;
    color: #ffaaaa; background: rgba(255,80,80,.07);
  }
  .admin-managed { color: #91afb5; font-size: 10px; }
  .verified { color: #4ce3a0 !important; }
  .refresh { margin-top: 15px; }
  .footer {
    max-width: 1100px; margin: 35px auto 0; padding-top: 20px;
    display: flex; justify-content: space-between; border-top: 1px solid rgba(169,220,220,.12);
    color: #77969d; font-size: 10px;
  }
  .footer a { color: #53dbe5; }
  .notice {
    max-width: 1100px; margin: 15px auto; padding: 14px;
    border: 1px solid rgba(169,220,220,.16); border-radius: 10px;
    font-size: 12px; line-height: 1.7; overflow-wrap: anywhere;
  }
  .notice.error { color: #ffaaaa; border-color: rgba(255,133,133,.3); background: rgba(255,80,80,.07); }
  .notice.success { color: #8ce9b9; border-color: rgba(76,227,160,.25); background: rgba(76,227,160,.07); }
  .notice button { display: block; margin: 12px auto; }
  .notice a { display: block; text-align: center; }
  .loading {
    min-height: 100vh; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 15px; padding: 20px; color: #a6c4c8;
    background: #04131b; text-align: center;
  }
  .loader {
    width: 34px; height: 34px; border: 3px solid rgba(56,223,245,.15);
    border-top-color: #38dff5; border-radius: 50%; animation: spin .8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 650px) {
    .stats { grid-template-columns: 1fr; }
    .stat { padding: 16px; }
    .panel { padding: 18px; }
    .account { padding: 15px; }
    .detail { align-items: flex-start; padding: 12px 0; }
    .product-form { grid-template-columns: 1fr; padding: 13px; }
    .form-actions { flex-direction: column-reverse; align-items: stretch; }
    .form-actions button { width: 100%; }
    .panel-heading { align-items: flex-start; flex-direction: column; }
    .product-item { align-items: flex-start; flex-direction: column; }
    .product-actions { width: 100%; align-items: flex-start; }
    .product-status { flex-direction: row; align-items: center; }
    .action-buttons { justify-content: flex-start; }
    .footer { gap: 12px; }
  }
`;
