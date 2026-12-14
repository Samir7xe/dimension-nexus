
"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "../../admin-shell";

type Application = {
  id: string;
  applicantName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string | null;
  websiteUrl: string | null;
  socialLinks: Record<string, string> | null;
  description: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  adminNote: string | null;
  reviewedAt: string | null;
  submittedAt: string;
  user: { id: string; name: string | null; email: string } | null;
  reviewedBy: { name: string | null; email: string } | null;
  sellerProfile: {
    id: string;
    status: string;
    isActive: boolean;
    isVerified: boolean;
  } | null;
};

type Stats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  withdrawn: number;
};

const EMPTY_STATS: Stats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  withdrawn: 0,
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

function formatDate(value: string) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Detail({
  label,
  value,
  link = false,
}: {
  label: string;
  value: string | null | undefined;
  link?: boolean;
}) {
  const safeValue = value?.trim();

  let safeLink: string | null = null;

  if (link && safeValue) {
    try {
      const parsed = new URL(safeValue);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        safeLink = parsed.toString();
      }
    } catch {
      safeLink = null;
    }
  }

  return (
    <div className="detail-item">
      <span>{label}</span>
      {safeLink ? (
        <a href={safeLink} target="_blank" rel="noopener noreferrer">
          {safeValue}
        </a>
      ) : (
        <strong>{safeValue || "—"}</strong>
      )}
    </div>
  );
}

export default function SellerApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [status, setStatus] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const response = await fetch(
        `/api/admin/seller-applications?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load applications.");
      }

      setApplications(result.applications || []);
      setStats(result.stats || EMPTY_STATS);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadApplications();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadApplications]);

  function openApplication(application: Application) {
    setSelected(application);
    setAdminNote(application.adminNote || "");
    setNotice("");
    setError("");
  }

  async function reviewApplication(
    nextStatus: "APPROVED" | "REJECTED"
  ) {
    if (!selected || saving) return;

    if (nextStatus === "APPROVED" && !selected.user) {
      setError(
        "Google Account linking is required before approving this application."
      );
      return;
    }

    const confirmation =
      nextStatus === "APPROVED"
        ? "Approve this seller application and create or verify its Seller Profile?"
        : "Reject this seller application?";

    if (!window.confirm(confirmation)) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/seller-applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: selected.id,
          status: nextStatus,
          adminNote,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update application.");
      }

      setNotice(result.message || "Application updated.");
      setSelected(null);
      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update application."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Fashion Seller Applications"
      description="Review seller applications and manage approval decisions."
    >
      <main className="seller-admin">
        <section className="seller-hero">
          <div>
            <span className="eyebrow">DIMENSION NEXUS / FASHION / SELLERS</span>
            <h2>
              Seller <span>Review Center</span>
            </h2>
            <p>
              Review fashion seller applications, verify business
              information and manage approval decisions.
            </p>
          </div>
          <div className="hero-symbol" aria-hidden="true">♧</div>
        </section>

        <section className="stats-grid">
          {[
            ["Total", stats.total],
            ["Pending", stats.pending],
            ["Approved", stats.approved],
            ["Rejected", stats.rejected],
          ].map(([label, value]) => (
            <div className="stat-card" key={String(label)}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </section>

        <section className="applications-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">APPLICATION DATABASE</span>
              <h3>Seller Applications</h3>
              <p>Search, filter and open an application to review it.</p>
            </div>

            <button
              className="refresh-button"
              type="button"
              onClick={() => void loadApplications()}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="filters">
            <input
              type="search"
              placeholder="Search name, email, business or phone..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              aria-label="Search seller applications"
            />

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter application status"
            >
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
              <option value="ALL">All applications</option>
            </select>
          </div>

          {notice && <div className="success-message">{notice}</div>}
          {error && <div className="error-message">{error}</div>}

          {loading ? (
            <div className="empty-state">Loading applications...</div>
          ) : applications.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">♧</span>
              <strong>No applications found</strong>
              <p>There are no applications matching the selected filter.</p>
            </div>
          ) : (
            <div className="application-list">
              {applications.map((application) => (
                <button
                  type="button"
                  className="application-card"
                  key={application.id}
                  onClick={() => openApplication(application)}
                >
                  <div className="application-main">
                    <div className="avatar">
                      {application.businessName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="application-info">
                      <strong>{application.businessName}</strong>
                      <span>{application.applicantName}</span>
                      <small>{application.email}</small>
                    </div>
                  </div>

                  <div className="application-meta">
                    <span className={`status status-${application.status.toLowerCase()}`}>
                      {STATUS_LABELS[application.status] || application.status}
                    </span>
                    {!application.user && (
                      <small className="account-pending-label">
                        Account not linked
                      </small>
                    )}
                    <small>{formatDate(application.submittedAt)}</small>
                    <span className="open-arrow">→</span>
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
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <section
              className="review-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="review-title"
            >
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">APPLICATION DETAILS</span>
                  <h3 id="review-title">{selected.businessName}</h3>
                </div>
                <button
                  type="button"
                  className="close-button"
                  onClick={() => setSelected(null)}
                  aria-label="Close application details"
                >
                  ×
                </button>
              </div>

              <div className="detail-grid">
                <Detail label="Applicant" value={selected.applicantName} />
                <Detail label="Email" value={selected.email} />
                <Detail label="Phone" value={selected.phone} />
                <Detail label="Business type" value={selected.businessType} />
                <Detail label="Website" value={selected.websiteUrl} link />
                <Detail
                  label="Location"
                  value={[
                    selected.address,
                    selected.city,
                    selected.state,
                    selected.country,
                  ].filter(Boolean).join(", ")}
                />
                <Detail label="Submitted" value={formatDate(selected.submittedAt)} />
                <Detail label="Status" value={STATUS_LABELS[selected.status]} />
              </div>

              {!selected.user && (
                <div className="account-warning" role="status">
                  <strong>Seller Account Not Linked</strong>
                  <p>
                    এই আবেদনের সঙ্গে এখনো Google Account লিংক হয়নি।
                    আবেদনকারীকে Seller পেজে গিয়ে আবেদনে দেওয়া একই ইমেইল
                    দিয়ে Google Sign-In করতে বলুন। Account লিংক সম্পন্ন হলে
                    আবার এখানে ফিরে আবেদনটি Approve করতে পারবেন।
                  </p>
                </div>
              )}

              <div className="description-block">
                <span>Business description</span>
                <p>{selected.description}</p>
              </div>

              {selected.socialLinks &&
                Object.entries(selected.socialLinks).length > 0 && (
                  <div className="social-block">
                    <span>Social links</span>
                    {Object.entries(selected.socialLinks).map(([label, url]) => (
                      <a
                        key={label}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {label}: {url}
                      </a>
                    ))}
                  </div>
                )}

              {selected.user && (
                <div className="account-note">
                  Linked user account: {selected.user.email}
                </div>
              )}

              {selected.sellerProfile && (
                <div className="account-note">
                  Seller profile exists · {selected.sellerProfile.status}
                  {selected.sellerProfile.isVerified ? " · Verified" : ""}
                  {!selected.sellerProfile.isActive ? " · Inactive" : ""}
                </div>
              )}

              {selected.reviewedBy && (
                <div className="account-note">
                  Previously reviewed by:{" "}
                  {selected.reviewedBy.name || selected.reviewedBy.email}
                </div>
              )}

              <label className="note-label" htmlFor="admin-note">
                Admin note
              </label>
              <textarea
                id="admin-note"
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Write an internal review note..."
              />

              {selected.status === "PENDING" ? (
                <div className="review-actions">
                  <button
                    type="button"
                    className="reject-button"
                    disabled={saving}
                    onClick={() => void reviewApplication("REJECTED")}
                  >
                    {saving ? "Saving..." : "Reject"}
                  </button>
                  <button
                    type="button"
                    className="approve-button"
                    disabled={saving || !selected.user}
                    title={!selected.user ? "Google Account linking is required before approval." : undefined}
                    onClick={() => void reviewApplication("APPROVED")}
                  >
                    {saving ? "Saving..." : selected.user ? "Approve Seller" : "Google Account Required"}
                  </button>
                </div>
              ) : (
                <p className="read-only-note">
                  This application has already been reviewed. The review
                  action is disabled in this view.
                </p>
              )}
            </section>
          </div>
        )}
      </main>

      <style jsx>{`
        .seller-admin {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          color: #edf5ff;
          padding-bottom: 30px;
        }

        .seller-hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 25px;
          border: 1px solid #24485e;
          border-radius: 19px;
          background: radial-gradient(circle at 90% 30%, #1a9caa22, transparent 35%), linear-gradient(125deg, #112c47, #0b192d);
        }

        .eyebrow {
          color: #68dedb;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .seller-hero h2 {
          margin: 12px 0 8px;
          font-size: clamp(23px, 5vw, 32px);
          line-height: 1.25;
        }

        .seller-hero h2 span { color: #6ce1dc; }

        .seller-hero p {
          max-width: 600px;
          margin: 0;
          color: #9bb1c8;
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-symbol {
          display: grid;
          place-items: center;
          width: 75px;
          height: 75px;
          flex-shrink: 0;
          border: 1px solid #36717c;
          border-radius: 22px;
          background: #12394a;
          color: #75e4dd;
          font-size: 39px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 11px;
          margin: 18px 0;
        }

        .stat-card {
          display: grid;
          gap: 9px;
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #0e2034;
        }

        .stat-card span { color: #91a9c0; font-size: 10px; }
        .stat-card strong { color: #72e1dc; font-size: 24px; }

        .applications-panel {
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

        .panel-heading h3 { margin: 7px 0 5px; font-size: 18px; }
        .panel-heading p { margin: 0; color: #91a8bf; font-size: 10px; line-height: 1.7; }

        .refresh-button, .pagination button {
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

        button:disabled { opacity: 0.45; cursor: not-allowed; }

        .filters {
          display: grid;
          grid-template-columns: 1fr 180px;
          gap: 10px;
          margin: 19px 0;
        }

        .filters input, .filters select, .review-modal textarea {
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

        .filters input:focus, .filters select:focus, .review-modal textarea:focus {
          border-color: #55cfd0;
        }

        .success-message, .error-message {
          margin: 12px 0;
          padding: 11px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.6;
        }

        .success-message { border: 1px solid #276e5d; background: #12372f; color: #a5ead1; }
        .error-message { border: 1px solid #75424c; background: #381d29; color: #ffb4c0; }

        .application-list { display: grid; gap: 9px; }

        .application-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          padding: 13px;
          border: 1px solid #263e57;
          border-radius: 12px;
          background: #102137;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .application-card:hover { border-color: #4c9eaa; background: #132b43; }

        .application-main, .application-meta {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .avatar {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 12px;
          background: #164052;
          color: #75e4dd;
          font-size: 17px;
          font-weight: 800;
        }

        .application-info { display: grid; gap: 4px; min-width: 0; }
        .application-info strong { overflow: hidden; color: #edf5ff; font-size: 12px; text-overflow: ellipsis; }
        .application-info span { color: #a9bfd3; font-size: 10px; }
        .application-info small, .application-meta small { color: #809ab3; font-size: 9px; overflow-wrap: anywhere; }
        .application-meta { justify-content: flex-end; flex-wrap: wrap; }
        .status { padding: 5px 8px; border-radius: 20px; font-size: 9px; font-weight: 800; }
        .status-pending { background: #4a3a1c; color: #f6d58a; }
        .status-approved { background: #153e35; color: #8be0bd; }
        .status-rejected { background: #49232e; color: #ffabb9; }
        .status-withdrawn { background: #303b4a; color: #c0cedd; }
        .account-pending-label { color: #f2d18b !important; font-weight: 800; }
        .open-arrow { color: #6ce1dc; font-size: 18px; }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 45px 15px;
          color: #91a8bf;
          text-align: center;
          font-size: 11px;
        }

        .empty-state strong { color: #eaf4ff; font-size: 13px; }
        .empty-state p { margin: 0; }
        .empty-icon { color: #6ce1dc; font-size: 30px; }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          margin-top: 18px;
          color: #9bb1c8;
          font-size: 10px;
        }

        .modal-backdrop {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 15px;
          overflow-y: auto;
          background: #020914d9;
          backdrop-filter: blur(7px);
        }

        .review-modal {
          width: min(100%, 680px);
          max-height: 92vh;
          overflow-y: auto;
          padding: 21px;
          border: 1px solid #31556c;
          border-radius: 17px;
          background: #0d1d30;
          color: #edf5ff;
          box-shadow: 0 20px 70px #0008;
        }

        .modal-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 19px;
        }

        .modal-heading h3 { margin: 7px 0 0; font-size: 19px; overflow-wrap: anywhere; }

        .close-button {
          width: 34px;
          height: 34px;
          border: 1px solid #36536b;
          border-radius: 9px;
          background: #152b40;
          color: #d9eafa;
          font-size: 22px;
          cursor: pointer;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .detail-item {
          display: grid;
          gap: 6px;
          min-width: 0;
          padding: 11px;
          border: 1px solid #263e57;
          border-radius: 10px;
          background: #102238;
        }

        .detail-item span, .description-block > span, .social-block > span {
          color: #80a0ba;
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.7px;
        }

        .detail-item strong, .detail-item a {
          color: #e8f3ff;
          font-size: 11px;
          overflow-wrap: anywhere;
          font-weight: 650;
        }

        .detail-item a { color: #70dedb; }

        .account-warning {
          margin-top: 13px;
          padding: 13px;
          border: 1px solid #8a6830;
          border-radius: 10px;
          background: #352b19;
          color: #f4d99e;
        }

        .account-warning strong {
          display: block;
          margin-bottom: 6px;
          font-size: 11px;
        }

        .account-warning p {
          margin: 0;
          font-size: 10px;
          line-height: 1.75;
        }

        .description-block, .social-block {
          display: grid;
          gap: 9px;
          margin-top: 14px;
          padding: 13px;
          border: 1px solid #263e57;
          border-radius: 10px;
          background: #102238;
        }

        .description-block p {
          margin: 0;
          color: #d4e2ef;
          font-size: 11px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .social-block a { color: #70dedb; font-size: 10px; overflow-wrap: anywhere; }
        .account-note { margin-top: 10px; color: #9db6cc; font-size: 10px; overflow-wrap: anywhere; }
        .note-label { display: block; margin: 17px 0 8px; color: #b5ccdf; font-size: 10px; font-weight: 750; }
        .review-modal textarea { resize: vertical; line-height: 1.6; }

        .review-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 15px;
        }

        .reject-button, .approve-button {
          min-height: 40px;
          padding: 0 17px;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .reject-button { border: 1px solid #874354; background: #46232e; color: #ffb7c3; }
        .approve-button { border: 1px solid #287d75; background: #14534f; color: #a8f0e5; }
        .read-only-note { margin: 14px 0 0; color: #91a8bf; font-size: 10px; line-height: 1.6; }

        @media (max-width: 650px) {
          .seller-hero { padding: 19px; }
          .hero-symbol { width: 52px; height: 52px; border-radius: 15px; font-size: 28px; }
          .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .applications-panel { padding: 13px; }
          .filters { grid-template-columns: 1fr; }
          .application-card { align-items: flex-start; }
          .application-meta { align-items: flex-end; flex-direction: column; gap: 6px; }
          .application-info small { max-width: 175px; }
          .detail-grid { grid-template-columns: 1fr; }
          .review-modal { padding: 15px; }
          .review-actions { flex-direction: column-reverse; }
          .review-actions button { width: 100%; }
        }
      `}</style>
    </AdminShell>
  );
}
