
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "../../admin-shell";

type SellerStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

type Seller = {
  id: string;
  userId: string;
  sellerName: string;
  businessName: string;
  email: string;
  phone: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  status: SellerStatus;
  isActive: boolean;
  isVerified: boolean;
  adminNote: string | null;
  approvedAt: string | null;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    createdAt: string;
  };
  application: {
    id: string;
    submittedAt: string;
    reviewedAt: string | null;
  } | null;
  _count: {
    products: number;
  };
};

type Stats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  suspended: number;
};

const EMPTY_STATS: Stats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  suspended: 0,
};

const STATUS_LABELS: Record<SellerStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SUSPENDED: "Suspended",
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
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export default function SellerControlPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<Seller | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSellers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (search.trim()) params.set("search", search.trim());
      if (status !== "ALL") params.set("status", status);

      const response = await fetch(
        `/api/admin/sellers?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load sellers.");
      }

      setSellers(result.sellers || []);
      setStats(result.stats || EMPTY_STATS);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSellers();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadSellers]);

  async function performAction(
    action: "SUSPEND" | "ACTIVATE" | "VERIFY" | "UNVERIFY"
  ) {
    if (!selected || saving) return;

    const messages: Record<string, string> = {
      SUSPEND: "Suspend this seller account?",
      ACTIVATE: "Activate this seller account?",
      VERIFY: "Verify this seller?",
      UNVERIFY: "Remove seller verification?",
    };

    if (!window.confirm(messages[action])) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/sellers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          sellerId: selected.id,
          action,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update seller.");
      }

      setNotice(result.message || "Seller updated successfully.");
      setSelected(result.seller || null);
      await loadSellers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update seller."
      );
    } finally {
      setSaving(false);
    }
  }

  function openSeller(seller: Seller) {
    setSelected(seller);
    setError("");
    setNotice("");
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Admin Seller Control"
      description="Manage approved fashion sellers, account status and verification."
    >
      <main className="seller-control">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">
              DIMENSION NEXUS / FASHION MARKETPLACE
            </span>
            <h2>
              Seller <span>Control Center</span>
            </h2>
            <p>
              Manage seller accounts, control marketplace access and
              review verification status from one workspace.
            </p>
          </div>
          <div className="hero-icon" aria-hidden="true">♧</div>
        </section>

        <div className="audit-action">
          <div className="audit-action-copy">
            <span className="audit-action-icon">◷</span>
            <div>
              <strong>Verification Audit History</strong>
              <p>
                Review seller verification changes, admin activity
                and recorded reasons.
              </p>
            </div>
          </div>

          <Link
            href="/creator-room-7f3c/information/seller-control/audit"
            className="audit-link"
          >
            View Audit History <span aria-hidden="true">→</span>
          </Link>
        </div>

        <section className="stats-grid">
          {[
            { label: "Total Sellers", value: stats.total, icon: "♧" },
            { label: "Approved", value: stats.approved, icon: "✓" },
            { label: "Pending", value: stats.pending, icon: "◷" },
            { label: "Suspended", value: stats.suspended, icon: "⊘" },
            { label: "Rejected", value: stats.rejected, icon: "×" },
          ].map((item) => (
            <div className="stat-card" key={item.label}>
              <span className="stat-icon">{item.icon}</span>
              <span className="stat-label">{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </section>

        <section className="seller-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SELLER DATABASE</span>
              <h3>Seller Accounts</h3>
              <p>
                Open a seller account to manage its access and verification.
              </p>
            </div>

            <button
              type="button"
              className="refresh-button"
              onClick={() => void loadSellers()}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="filters">
            <input
              type="search"
              value={search}
              placeholder="Search seller, business, email or phone..."
              aria-label="Search sellers"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />

            <select
              value={status}
              aria-label="Filter seller status"
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {notice && <div className="notice">{notice}</div>}
          {error && <div className="error">{error}</div>}

          {loading ? (
            <div className="empty-state">Loading seller accounts...</div>
          ) : sellers.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">♧</span>
              <strong>No seller accounts found</strong>
              <p>Try another search or status filter.</p>
            </div>
          ) : (
            <div className="seller-list">
              {sellers.map((seller) => (
                <button
                  type="button"
                  className="seller-card"
                  key={seller.id}
                  onClick={() => openSeller(seller)}
                >
                  <div className="seller-main">
                    <div className="avatar">
                      {seller.businessName.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="seller-info">
                      <strong>{seller.businessName}</strong>
                      <span>{seller.sellerName}</span>
                      <small>{seller.email}</small>
                    </div>
                  </div>

                  <div className="seller-meta">
                    <span className={`status status-${seller.status.toLowerCase()}`}>
                      {STATUS_LABELS[seller.status]}
                    </span>

                    {seller.isVerified && (
                      <span className="verified">✓ Verified</span>
                    )}

                    <small>{seller._count.products} products</small>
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
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>Page {page} of {totalPages}</span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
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
              if (event.target === event.currentTarget && !saving) {
                setSelected(null);
              }
            }}
          >
            <section
              className="seller-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="seller-modal-title"
            >
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">SELLER ACCOUNT DETAILS</span>
                  <h3 id="seller-modal-title">{selected.businessName}</h3>
                </div>

                <button
                  type="button"
                  className="close-button"
                  onClick={() => setSelected(null)}
                  disabled={saving}
                  aria-label="Close seller details"
                >
                  ×
                </button>
              </div>

              <div className="detail-grid">
                <div className="detail-item">
                  <span>Seller name</span>
                  <strong>{selected.sellerName}</strong>
                </div>

                <div className="detail-item">
                  <span>Business name</span>
                  <strong>{selected.businessName}</strong>
                </div>

                <div className="detail-item">
                  <span>Email</span>
                  <strong>{selected.email}</strong>
                </div>

                <div className="detail-item">
                  <span>Phone</span>
                  <strong>{selected.phone}</strong>
                </div>

                <div className="detail-item">
                  <span>Account status</span>
                  <strong>{STATUS_LABELS[selected.status]}</strong>
                </div>

                <div className="detail-item">
                  <span>Verification</span>
                  <strong>
                    {selected.isVerified ? "Verified" : "Not verified"}
                  </strong>
                </div>

                <div className="detail-item">
                  <span>Marketplace access</span>
                  <strong>{selected.isActive ? "Active" : "Inactive"}</strong>
                </div>

                <div className="detail-item">
                  <span>Products</span>
                  <strong>{selected._count.products}</strong>
                </div>

                <div className="detail-item">
                  <span>Seller since</span>
                  <strong>{formatDate(selected.createdAt)}</strong>
                </div>

                <div className="detail-item">
                  <span>Approved on</span>
                  <strong>{formatDate(selected.approvedAt)}</strong>
                </div>

                <div className="detail-item">
                  <span>Suspended on</span>
                  <strong>{formatDate(selected.suspendedAt)}</strong>
                </div>

                <div className="detail-item">
                  <span>Linked account</span>
                  <strong>{selected.user.email}</strong>
                </div>
              </div>

              {selected.websiteUrl && (
                <div className="website-block">
                  <span>Website</span>
                  {safeUrl(selected.websiteUrl) ? (
                    <a
                      href={safeUrl(selected.websiteUrl) || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {selected.websiteUrl}
                    </a>
                  ) : (
                    <strong>{selected.websiteUrl}</strong>
                  )}
                </div>
              )}

              {selected.description && (
                <div className="description-block">
                  <span>Business description</span>
                  <p>{selected.description}</p>
                </div>
              )}

              {selected.adminNote && (
                <div className="description-block">
                  <span>Admin note</span>
                  <p>{selected.adminNote}</p>
                </div>
              )}

              {notice && <div className="notice">{notice}</div>}
              {error && <div className="error">{error}</div>}

              <div className="control-section">
                <span className="control-title">ACCOUNT CONTROL</span>

                {selected.status === "APPROVED" ? (
                  <button
                    type="button"
                    className="danger-button"
                    disabled={saving}
                    onClick={() => void performAction("SUSPEND")}
                  >
                    {saving ? "Updating..." : "Suspend Seller"}
                  </button>
                ) : selected.status === "SUSPENDED" ? (
                  <button
                    type="button"
                    className="activate-button"
                    disabled={saving}
                    onClick={() => void performAction("ACTIVATE")}
                  >
                    {saving ? "Updating..." : "Activate Seller"}
                  </button>
                ) : (
                  <p className="restriction-note">
                    Only approved seller accounts can be suspended.
                    Pending and rejected applications are managed in
                    Seller Applications.
                  </p>
                )}
              </div>

              <div className="control-section">
                <span className="control-title">VERIFICATION CONTROL</span>

                <button
                  type="button"
                  className={selected.isVerified ? "unverify-button" : "verify-button"}
                  disabled={saving}
                  onClick={() =>
                    void performAction(
                      selected.isVerified ? "UNVERIFY" : "VERIFY"
                    )
                  }
                >
                  {saving
                    ? "Updating..."
                    : selected.isVerified
                      ? "Remove Verification"
                      : "Verify Seller"}
                </button>
              </div>

              <p className="modal-note">
                Account suspension changes seller status and disables
                marketplace access. Verification is a separate control.
              </p>
            </section>
          </div>
        )}
      </main>

      <style jsx>{`
        .seller-control {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          padding-bottom: 35px;
          color: #edf5ff;
        }

        .hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 25px;
          border: 1px solid #24485e;
          border-radius: 19px;
          background:
            radial-gradient(circle at 90% 30%, #1a9caa22, transparent 35%),
            linear-gradient(125deg, #112c47, #0b192d);
        }

        .hero-copy {
          max-width: 680px;
        }

        .eyebrow {
          color: #68dedb;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .hero h2 {
          margin: 12px 0 8px;
          font-size: clamp(23px, 5vw, 32px);
          line-height: 1.25;
        }

        .hero h2 span {
          color: #6ce1dc;
        }

        .hero p {
          margin: 0;
          color: #9bb1c8;
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-icon {
          display: grid;
          place-items: center;
          width: 70px;
          height: 70px;
          flex-shrink: 0;
          border: 1px solid #36717c;
          border-radius: 20px;
          background: #12394a;
          color: #75e4dd;
          font-size: 36px;
        }

        .audit-action {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-top: 15px;
          padding: 15px 17px;
          border: 1px solid #285367;
          border-radius: 13px;
          background: linear-gradient(110deg, #102b40, #0d2033);
        }

        .audit-action-copy {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .audit-action-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border: 1px solid #36717c;
          border-radius: 11px;
          background: #12394a;
          color: #75e4dd;
          font-size: 21px;
        }

        .audit-action-copy strong {
          display: block;
          color: #edf5ff;
          font-size: 12px;
        }

        .audit-action-copy p {
          margin: 5px 0 0;
          color: #91a9c0;
          font-size: 10px;
          line-height: 1.6;
        }

        .audit-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 37px;
          flex-shrink: 0;
          padding: 0 13px;
          border: 1px solid #347b83;
          border-radius: 9px;
          background: #123b46;
          color: #8ce8e5;
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
          transition: background 160ms ease, border-color 160ms ease;
        }

        .audit-link:hover {
          border-color: #58cbd0;
          background: #174b57;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
          margin: 17px 0;
        }

        .stat-card {
          display: grid;
          gap: 7px;
          padding: 14px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #0e2034;
        }

        .stat-icon {
          color: #70dfda;
          font-size: 17px;
        }

        .stat-label {
          color: #91a9c0;
          font-size: 9px;
        }

        .stat-card strong {
          color: #72e1dc;
          font-size: 23px;
        }

        .seller-panel {
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 17px;
          background: #0b192b;
        }

        .panel-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .panel-heading h3 {
          margin: 7px 0 5px;
          font-size: 18px;
        }

        .panel-heading p {
          margin: 0;
          color: #91a8bf;
          font-size: 10px;
          line-height: 1.7;
        }

        .refresh-button,
        .pagination button {
          min-height: 35px;
          padding: 0 11px;
          border: 1px solid #31566d;
          border-radius: 9px;
          background: #102b40;
          color: #a8e8e7;
          font-size: 10px;
          font-weight: 750;
          cursor: pointer;
        }

        button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .filters {
          display: grid;
          grid-template-columns: 1fr 180px;
          gap: 10px;
          margin: 19px 0;
        }

        .filters input,
        .filters select {
          width: 100%;
          min-width: 0;
          padding: 12px;
          border: 1px solid #2b455e;
          border-radius: 10px;
          outline: none;
          background: #091627;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }

        .filters input:focus,
        .filters select:focus {
          border-color: #51cbd0;
          box-shadow: 0 0 0 2px #51cbd022;
        }

        .seller-list {
          display: grid;
          gap: 9px;
        }

        .seller-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          padding: 13px;
          border: 1px solid #263e57;
          border-radius: 12px;
          background: #102238;
          color: #edf5ff;
          text-align: left;
          cursor: pointer;
        }

        .seller-main,
        .seller-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .avatar {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 12px;
          background: #174354;
          color: #78e4df;
          font-weight: 800;
        }

        .seller-info {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .seller-info strong,
        .seller-info span,
        .seller-info small {
          overflow-wrap: anywhere;
        }

        .seller-info span,
        .seller-info small,
        .seller-meta small {
          color: #91a9c0;
          font-size: 10px;
        }

        .seller-meta {
          justify-content: flex-end;
          flex-wrap: wrap;
        }

        .status,
        .verified {
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .status-approved {
          background: #123d36;
          color: #72e4bd;
        }

        .status-pending {
          background: #493a1c;
          color: #f4d27c;
        }

        .status-rejected,
        .status-suspended {
          background: #49252e;
          color: #ff9ba8;
        }

        .verified {
          background: #123d48;
          color: #75e4e4;
        }

        .arrow {
          color: #6ce1dc;
          font-size: 18px;
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          margin-top: 18px;
          color: #9bb1c8;
          font-size: 10px;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 8px;
          padding: 35px 15px;
          color: #91a9c0;
          text-align: center;
          font-size: 11px;
        }

        .empty-icon {
          color: #70dfda;
          font-size: 30px;
        }

        .empty-state strong {
          color: #edf5ff;
          font-size: 13px;
        }

        .empty-state p {
          margin: 0;
        }

        .notice,
        .error {
          margin: 12px 0;
          padding: 11px;
          border-radius: 9px;
          font-size: 11px;
        }

        .notice {
          border: 1px solid #286b59;
          background: #10352f;
          color: #8ce8c5;
        }

        .error {
          border: 1px solid #78404b;
          background: #3b202b;
          color: #ffabb5;
        }

        .modal-backdrop {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 15px;
          background: #020813d9;
        }

        .seller-modal {
          width: 100%;
          max-width: 680px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 20px;
          border: 1px solid #31536a;
          border-radius: 17px;
          background: #0b192b;
          color: #edf5ff;
        }

        .modal-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .modal-heading h3 {
          margin: 7px 0 0;
          font-size: 19px;
        }

        .close-button {
          width: 34px;
          height: 34px;
          border: 1px solid #31536a;
          border-radius: 9px;
          background: #132b40;
          color: #d9f6f5;
          font-size: 22px;
          cursor: pointer;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .detail-item,
        .website-block,
        .description-block {
          display: grid;
          gap: 6px;
          min-width: 0;
          padding: 12px;
          border: 1px solid #263e57;
          border-radius: 10px;
          background: #102238;
        }

        .detail-item span,
        .website-block span,
        .description-block span {
          color: #8faac1;
          font-size: 9px;
        }

        .detail-item strong,
        .website-block a,
        .website-block strong {
          color: #e8f5ff;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .website-block,
        .description-block {
          margin-top: 10px;
        }

        .website-block a {
          color: #72e1dc;
        }

        .description-block p {
          margin: 0;
          color: #c0d0df;
          font-size: 11px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .control-section {
          display: grid;
          gap: 10px;
          margin-top: 18px;
          padding: 14px;
          border: 1px solid #2b455e;
          border-radius: 11px;
          background: #102238;
        }

        .control-title {
          color: #72dedb;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .danger-button,
        .activate-button,
        .verify-button,
        .unverify-button {
          min-height: 39px;
          padding: 0 13px;
          border: 1px solid transparent;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .danger-button {
          border-color: #87404b;
          background: #49232e;
          color: #ffadb5;
        }

        .activate-button,
        .verify-button {
          border-color: #287568;
          background: #12433d;
          color: #8ce8cf;
        }

        .unverify-button {
          border-color: #53627a;
          background: #26364a;
          color: #c2d1e2;
        }

        .restriction-note,
        .modal-note {
          margin: 0;
          color: #9bb1c8;
          font-size: 10px;
          line-height: 1.7;
        }

        .modal-note {
          margin-top: 14px;
        }

        @media (max-width: 700px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .stats-grid .stat-card:first-child {
            grid-column: span 2;
          }

          .hero {
            padding: 18px;
          }

          .hero-icon {
            width: 52px;
            height: 52px;
            font-size: 27px;
          }

          .seller-panel {
            padding: 13px;
          }

          .filters {
            grid-template-columns: 1fr;
          }

          .seller-card {
            align-items: flex-start;
            flex-direction: column;
          }

          .seller-meta {
            justify-content: flex-start;
            padding-left: 52px;
          }
        }

        @media (max-width: 520px) {
          .audit-action {
            align-items: flex-start;
            flex-direction: column;
          }

          .audit-link {
            width: 100%;
          }
        }

        @media (max-width: 420px) {
          .detail-grid {
            grid-template-columns: 1fr;
          }

          .panel-heading {
            flex-direction: column;
          }

          .seller-modal {
            padding: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .audit-link {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
