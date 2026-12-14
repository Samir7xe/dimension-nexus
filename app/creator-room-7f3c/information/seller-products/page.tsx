"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "../../admin-shell";

type PublishStatus = "draft" | "published" | "archived";

type Seller = {
  id: string;
  sellerName: string;
  businessName: string;
  email: string;
  status: string;
  isActive: boolean;
  isVerified: boolean;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Media = {
  id: string;
  fileUrl: string;
  altText: string | null;
};

type ProductMedia = {
  id: string;
  displayOrder: number;
  media: Media;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  type: string;
  status: string;
  publishStatus: PublishStatus;
  isVisible: boolean;
  isVerified: boolean;
  isFeatured: boolean;
  createdAt: string;
  publishedAt: string | null;
  websiteUrl: string | null;
  accessUrl: string | null;
  seller: Seller | null;
  category: Category | null;
  subcategory: Category | null;
  logo: Media | null;
  mediaItems: ProductMedia[];
};

type Stats = {
  total: number;
  draft: number;
  published: number;
  archived: number;
  hidden: number;
};

const EMPTY_STATS: Stats = {
  total: 0,
  draft: 0,
  published: 0,
  archived: 0,
  hidden: 0,
};

const STATUS_LABELS: Record<PublishStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const ACTION_LABELS: Record<string, string> = {
  PUBLISH: "Publish",
  UNPUBLISH: "Unpublish",
  ARCHIVE: "Archive",
  HIDE: "Hide product",
  SHOW: "Show product",
  VERIFY: "Verify product",
  UNVERIFY: "Remove verification",
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function safeUrl(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol === "http:" ||
      url.protocol === "https:"
    ) {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export default function SellerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (status !== "ALL") {
        params.set("status", status);
      }

      const response = await fetch(
        `/api/admin/seller-products?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Could not load seller products."
        );
      }

      setProducts(result.products || []);
      setStats(result.stats || EMPTY_STATS);
      setTotalPages(
        Math.max(1, result.pagination?.totalPages || 1)
      );

      setSelected((current) => {
        if (!current) return null;

        return (
          (result.products || []).find(
            (item: Product) => item.id === current.id
          ) || null
        );
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProducts();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  async function performAction(
    product: Product,
    action: string
  ) {
    if (saving) return;

    const confirmationMessages: Record<string, string> = {
      PUBLISH: "Publish this seller product?",
      UNPUBLISH: "Move this product back to draft?",
      ARCHIVE: "Archive this product?",
      HIDE: "Hide this product from public view?",
      SHOW: "Make this product visible?",
      VERIFY: "Verify this product?",
      UNVERIFY: "Remove product verification?",
    };

    const confirmed = window.confirm(
      confirmationMessages[action] || "Continue with this action?"
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/admin/seller-products",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({
            productId: product.id,
            action,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Could not update this product."
        );
      }

      setNotice(
        result.message || "Product updated successfully."
      );

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update product."
      );
    } finally {
      setSaving(false);
    }
  }

  function openProduct(product: Product) {
    setSelected(product);
    setError("");
    setNotice("");
  }

  function productActions(product: Product) {
    return (
      <div className="action-grid">
        {product.publishStatus === "published" ? (
          <button
            type="button"
            className="action-button secondary"
            disabled={saving}
            onClick={() =>
              void performAction(product, "UNPUBLISH")
            }
          >
            Unpublish
          </button>
        ) : (
          <button
            type="button"
            className="action-button primary"
            disabled={
              saving ||
              product.seller?.status !== "APPROVED" ||
              !product.seller?.isActive
            }
            title={
              product.seller?.status !== "APPROVED" ||
              !product.seller?.isActive
                ? "Seller must be approved and active."
                : "Publish product"
            }
            onClick={() =>
              void performAction(product, "PUBLISH")
            }
          >
            Publish
          </button>
        )}

        {product.publishStatus !== "archived" && (
          <button
            type="button"
            className="action-button secondary"
            disabled={saving}
            onClick={() =>
              void performAction(product, "ARCHIVE")
            }
          >
            Archive
          </button>
        )}

        <button
          type="button"
          className="action-button secondary"
          disabled={saving}
          onClick={() =>
            void performAction(
              product,
              product.isVisible ? "HIDE" : "SHOW"
            )
          }
        >
          {product.isVisible ? "Hide" : "Show"}
        </button>

        <button
          type="button"
          className={
            product.isVerified
              ? "action-button secondary"
              : "action-button verify"
          }
          disabled={saving}
          onClick={() =>
            void performAction(
              product,
              product.isVerified ? "UNVERIFY" : "VERIFY"
            )
          }
        >
          {product.isVerified
            ? "Remove verification"
            : "Verify"}
        </button>
      </div>
    );
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Seller Product Oversight"
      description="Review fashion seller products and control their publishing, visibility and verification."
    >
      <main className="oversight-page">
        <section className="hero">
          <div>
            <span className="eyebrow">
              DIMENSION NEXUS / FASHION MARKETPLACE
            </span>

            <h2>
              Seller Product <span>Oversight</span>
            </h2>

            <p>
              Monitor seller submissions, manage product publication
              and maintain marketplace quality from one place.
            </p>
          </div>

          <div className="hero-symbol" aria-hidden="true">
            ◈
          </div>
        </section>

        <section className="stats-grid">
          {[
            {
              label: "Total Products",
              value: stats.total,
              icon: "▦",
            },
            {
              label: "Published",
              value: stats.published,
              icon: "✓",
            },
            {
              label: "Draft",
              value: stats.draft,
              icon: "◷",
            },
            {
              label: "Archived",
              value: stats.archived,
              icon: "▣",
            },
            {
              label: "Hidden",
              value: stats.hidden,
              icon: "◉",
            },
          ].map((item) => (
            <article className="stat-card" key={item.label}>
              <span className="stat-icon">{item.icon}</span>
              <span className="stat-label">{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </section>

        <section className="product-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SELLER PRODUCT DATABASE</span>
              <h3>All Seller Products</h3>
              <p>
                Select a product to inspect its details and moderation
                controls.
              </p>
            </div>

            <button
              type="button"
              className="refresh-button"
              disabled={loading}
              onClick={() => void loadProducts()}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="filters">
            <input
              type="search"
              value={search}
              placeholder="Search product, seller or business..."
              aria-label="Search seller products"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />

            <select
              value={status}
              aria-label="Filter product publishing status"
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {notice && <div className="notice">{notice}</div>}
          {error && <div className="error">{error}</div>}

          {loading ? (
            <div className="empty-state">
              Loading seller products...
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">◈</span>
              <strong>No seller products found</strong>
              <p>
                Try another search or publishing status.
              </p>
            </div>
          ) : (
            <div className="product-list">
              {products.map((product) => (
                <button
                  type="button"
                  className="product-card"
                  key={product.id}
                  onClick={() => openProduct(product)}
                >
                  <div className="product-main">
                    <div className="product-image">
                      {product.logo?.fileUrl ? (
                        <img
                          src={product.logo.fileUrl}
                          alt={
                            product.logo.altText ||
                            product.name
                          }
                        />
                      ) : (
                        <span>◈</span>
                      )}
                    </div>

                    <div className="product-info">
                      <strong>{product.name}</strong>
                      <span>
                        {product.seller?.businessName ||
                          "Seller business"}
                      </span>
                      <small>
                        {product.category?.name ||
                          "Uncategorized"}{" "}
                        · {product.type.replaceAll("_", " ")}
                      </small>
                    </div>
                  </div>

                  <div className="product-meta">
                    <span
                      className={`status status-${product.publishStatus}`}
                    >
                      {STATUS_LABELS[product.publishStatus]}
                    </span>

                    {product.isVerified && (
                      <span className="verified">
                        ✓ Verified
                      </span>
                    )}

                    {!product.isVisible && (
                      <span className="hidden-label">
                        Hidden
                      </span>
                    )}

                    <span className="arrow">→</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="pagination">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() =>
                setPage((current) => current - 1)
              }
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Next
            </button>
          </div>
        </section>

        {selected && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(event) => {
              if (
                event.target === event.currentTarget &&
                !saving
              ) {
                setSelected(null);
              }
            }}
          >
            <section
              className="product-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-modal-title"
            >
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">
                    PRODUCT MODERATION DETAILS
                  </span>
                  <h3 id="product-modal-title">
                    {selected.name}
                  </h3>
                </div>

                <button
                  type="button"
                  className="close-button"
                  onClick={() => setSelected(null)}
                  disabled={saving}
                  aria-label="Close product details"
                >
                  ×
                </button>
              </div>

              <div className="modal-product">
                <div className="modal-image">
                  {selected.logo?.fileUrl ? (
                    <img
                      src={selected.logo.fileUrl}
                      alt={
                        selected.logo.altText ||
                        selected.name
                      }
                    />
                  ) : (
                    <span>◈</span>
                  )}
                </div>

                <div className="modal-product-info">
                  <strong>{selected.name}</strong>
                  <span>{selected.slug}</span>
                  <span>
                    {STATUS_LABELS[selected.publishStatus]}
                  </span>
                </div>
              </div>

              <div className="detail-grid">
                <div className="detail-item">
                  <span>Seller</span>
                  <strong>
                    {selected.seller?.sellerName || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Business</span>
                  <strong>
                    {selected.seller?.businessName || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Seller email</span>
                  <strong>
                    {selected.seller?.email || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Seller account</span>
                  <strong>
                    {selected.seller?.status || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Seller access</span>
                  <strong>
                    {selected.seller?.isActive
                      ? "Active"
                      : "Inactive"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Seller verification</span>
                  <strong>
                    {selected.seller?.isVerified
                      ? "Verified"
                      : "Not verified"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Product type</span>
                  <strong>
                    {selected.type.replaceAll("_", " ")}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Category</span>
                  <strong>
                    {selected.category?.name || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Subcategory</span>
                  <strong>
                    {selected.subcategory?.name || "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Publishing status</span>
                  <strong>
                    {STATUS_LABELS[selected.publishStatus]}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Visibility</span>
                  <strong>
                    {selected.isVisible ? "Visible" : "Hidden"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Product verification</span>
                  <strong>
                    {selected.isVerified
                      ? "Verified"
                      : "Not verified"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Submitted</span>
                  <strong>{formatDate(selected.createdAt)}</strong>
                </div>

                <div className="detail-item">
                                  <span>Description</span>
                  <strong>
                    {selected.shortDescription ||
                      selected.description ||
                      "—"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Website</span>
                  <strong>
                    {selected.websiteUrl || "—"}
                  </strong>
                </div>
              </div>

              {selected.mediaItems?.length > 0 && (
                <div className="media-section">
                  <h4>Product media</h4>
                  <div className="media-grid">
                    {selected.mediaItems.map((item) => (
                      <div
                        className="media-preview"
                        key={item.id}
                      >
                        {item.media?.fileUrl ? (
                          <img
                            src={item.media.fileUrl}
                            alt={
                              item.media.altText ||
                              selected.name
                            }
                          />
                        ) : (
                          <span>Media unavailable</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="modal-actions">
                {selected.publishStatus !== "published" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleAction(selected.id, "PUBLISH")
                    }
                    disabled={saving}
                  >
                    Publish
                  </button>
                )}

                {selected.publishStatus === "published" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleAction(selected.id, "UNPUBLISH")
                    }
                    disabled={saving}
                  >
                    Unpublish
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleAction(selected.id, "ARCHIVE")
                  }
                  disabled={saving}
                >
                  Archive
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      selected.id,
                      selected.isVisible ? "HIDE" : "SHOW"
                    )
                  }
                  disabled={saving}
                >
                  {selected.isVisible ? "Hide product" : "Show product"}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      selected.id,
                      selected.isVerified ? "UNVERIFY" : "VERIFY"
                    )
                  }
                  disabled={saving}
                >
                  {selected.isVerified ? "Remove verification" : "Verify"}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      <style jsx>{`
        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-top: 22px;
        }

        .detail-item {
          min-width: 0;
          padding: 13px;
          border: 1px solid rgba(130, 180, 220, 0.13);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.025);
        }

        .detail-item span,
        .detail-item strong {
          display: block;
          overflow-wrap: anywhere;
        }

        .detail-item span {
          color: #91a8bd;
          font-size: 12px;
          margin-bottom: 7px;
        }

        .detail-item strong {
          color: #eaf6ff;
          font-size: 13px;
        }

        .media-section {
          margin-top: 22px;
        }

        .media-section h4 {
          color: #eaf6ff;
          margin-bottom: 12px;
        }

        .media-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
          gap: 10px;
        }

        .media-preview {
          aspect-ratio: 1;
          overflow: hidden;
          border-radius: 12px;
          background: #10243a;
          display: grid;
          place-items: center;
          color: #91a8bd;
          font-size: 12px;
        }

        .media-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .modal-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 24px;
        }

        .modal-actions button {
          border: 1px solid rgba(67, 207, 232, 0.3);
          border-radius: 10px;
          padding: 10px 14px;
          background: rgba(28, 180, 210, 0.12);
          color: #bcefff;
          font-weight: 600;
          cursor: pointer;
        }

        .modal-actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 600px) {
          .detail-grid {
            grid-template-columns: 1fr;
          }

          .modal-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>
    </AdminShell>
  );
        }
