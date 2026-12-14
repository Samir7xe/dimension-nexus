
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "../../../admin-shell";

type VerificationLog = {
  id: string;
  adminEmail: string;
  previousVerified: boolean;
  newVerified: boolean;
  reason: string | null;
  createdAt: string;
};

type Seller = {
  id: string;
  sellerName: string;
  businessName: string;
  email: string;
  verificationLogs: VerificationLog[];
};

type ApiResponse = {
  success: boolean;
  message?: string;
  sellers?: Seller[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type AuditEntry = VerificationLog & {
  sellerId: string;
  sellerName: string;
  businessName: string;
  sellerEmail: string;
};

type FilterType = "ALL" | "VERIFIED" | "UNVERIFIED";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function SellerVerificationAuditPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSellers, setTotalSellers] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "100",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `/api/admin/sellers?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Could not load verification history."
        );
      }

      setSellers(result.sellers || []);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
      setTotalSellers(result.pagination?.total || 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load verification history."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  const entries = useMemo<AuditEntry[]>(() => {
    return sellers
      .flatMap((seller) =>
        (seller.verificationLogs || []).map((log) => ({
          ...log,
          sellerId: seller.id,
          sellerName: seller.sellerName || "Unknown seller",
          businessName: seller.businessName || "Unnamed business",
          sellerEmail: seller.email || "",
        }))
      )
      .filter((entry) => {
        if (filter === "VERIFIED") return entry.newVerified;
        if (filter === "UNVERIFIED") return !entry.newVerified;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [sellers, filter]);

  const verifiedCount = entries.filter(
    (entry) => entry.newVerified
  ).length;

  const unverifiedCount = entries.length - verifiedCount;

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Seller Verification Audit"
      description="Review the administrative history of seller verification changes."
    >
      <div className="audit-page">
        <section className="hero">
          <div>
            <span className="eyebrow">SELLER SECURITY RECORDS</span>
            <h2>Verification <span>Audit Log</span></h2>
            <p>
              Track when a seller was verified or unverified,
              which admin performed the action, and the recorded reason.
            </p>
          </div>

          <div className="hero-icon" aria-hidden="true">◷</div>
        </section>

        <div className="top-actions">
          <Link
            href="/creator-room-7f3c/information/seller-control"
            className="back-link"
          >
            ← Back to Seller Control
          </Link>

          <button
            type="button"
            className="refresh-button"
            onClick={() => void loadAudit()}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        <section className="stats-grid">
          <article className="stat-card">
            <span>Total loaded records</span>
            <strong>{entries.length}</strong>
          </article>

          <article className="stat-card verified-stat">
            <span>Verified actions</span>
            <strong>{verifiedCount}</strong>
          </article>

          <article className="stat-card unverified-stat">
            <span>Unverified actions</span>
            <strong>{unverifiedCount}</strong>
          </article>

          <article className="stat-card">
            <span>Sellers in current page</span>
            <strong>{sellers.length}</strong>
          </article>
        </section>

        <section className="audit-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">ADMIN ACTIVITY</span>
              <h3>Verification History</h3>
              <p>
                Seller directory contains {totalSellers} matching accounts.
              </p>
            </div>
          </div>

          <form className="search-form" onSubmit={applySearch}>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search seller, business or email..."
              aria-label="Search sellers"
            />
            <button type="submit">Search</button>
          </form>

          <div className="filter-row" aria-label="Filter audit records">
            {([
              ["ALL", "All actions"],
              ["VERIFIED", "Verified"],
              ["UNVERIFIED", "Unverified"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={filter === value ? "filter active" : "filter"}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="empty-state">
              <span className="loader" />
              <strong>Loading audit history...</strong>
            </div>
          ) : entries.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">◷</span>
              <strong>No verification records found</strong>
              <p>
                Verification changes will appear here when an admin
                verifies or removes verification from a seller.
              </p>
            </div>
          ) : (
            <div className="timeline">
              {entries.map((entry) => (
                <article className="audit-card" key={entry.id}>
                  <div className="audit-indicator">
                    <span className={entry.newVerified ? "dot verified-dot" : "dot unverified-dot"} />
                  </div>

                  <div className="audit-content">
                    <div className="audit-heading">
                      <div>
                        <span className={entry.newVerified ? "status verified-status" : "status unverified-status"}>
                          {entry.newVerified ? "✓ VERIFIED" : "UNVERIFIED"}
                        </span>

                        <h4>{entry.businessName}</h4>
                        <p>{entry.sellerName}</p>
                      </div>

                      <time dateTime={entry.createdAt}>
                        {formatDate(entry.createdAt)}
                      </time>
                    </div>

                    <div className="details-grid">
                      <div>
                        <span>Seller email</span>
                        <strong>{entry.sellerEmail || "Not available"}</strong>
                      </div>

                      <div>
                        <span>Admin account</span>
                        <strong>{entry.adminEmail || "Not available"}</strong>
                      </div>

                      <div>
                        <span>Previous status</span>
                        <strong>
                          {entry.previousVerified ? "Verified" : "Not verified"}
                        </strong>
                      </div>

                      <div>
                        <span>New status</span>
                        <strong>
                          {entry.newVerified ? "Verified" : "Not verified"}
                        </strong>
                      </div>
                    </div>

                    {entry.reason && (
                      <div className="reason">
                        <span>Admin reason</span>
                        <p>{entry.reason}</p>
                      </div>
                    )}

                    <div className="record-id">
                      Record ID: {entry.id}
                    </div>
                  </div>
                </article>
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

        <p className="audit-note">
          Each seller currently returns the latest 10 verification records
          from the existing Admin Seller API. Pagination applies to the
          seller directory, not to individual audit records.
        </p>
      </div>

      <style jsx>{`
        .audit-page {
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

        .hero > div:first-child {
          max-width: 720px;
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
          width: 65px;
          height: 65px;
          flex-shrink: 0;
          border: 1px solid #36717c;
          border-radius: 19px;
          background: #12394a;
          color: #75e4dd;
          font-size: 34px;
        }

        .top-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 17px 0;
        }

        .back-link {
          color: #75dedc;
          font-size: 11px;
          font-weight: 750;
          text-decoration: none;
        }

        .refresh-button,
        .search-form button,
        .pagination button {
          min-height: 36px;
          padding: 0 13px;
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

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 17px;
        }

        .stat-card {
          display: grid;
          gap: 8px;
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #0e2034;
        }

        .stat-card span {
          color: #91a9c0;
          font-size: 9px;
        }

        .stat-card strong {
          color: #72e1dc;
          font-size: 25px;
        }

        .verified-stat strong {
          color: #72e4bd;
        }

        .unverified-stat strong {
          color: #ffabb5;
        }

        .audit-panel {
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 17px;
          background: #0b192b;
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

        .search-form {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 9px;
          margin: 18px 0 13px;
        }

        .search-form input {
          width: 100%;
          min-width: 0;
          min-height: 39px;
          padding: 0 12px;
          border: 1px solid #2b455e;
          border-radius: 9px;
          outline: none;
          background: #091627;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }

        .search-form input:focus {
          border-color: #51cbd0;
          box-shadow: 0 0 0 2px #51cbd022;
        }

        .filter-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 17px;
        }

        .filter {
          min-height: 32px;
          padding: 0 12px;
          border: 1px solid #2b455e;
          border-radius: 20px;
          background: #102238;
          color: #9bb1c8;
          font-size: 10px;
          cursor: pointer;
        }

        .filter.active {
          border-color: #3a999b;
          background: #123b46;
          color: #8ce8e5;
        }

        .error-message {
          margin: 12px 0;
          padding: 12px;
          border: 1px solid #78404b;
          border-radius: 9px;
          background: #3b202b;
          color: #ffabb5;
          font-size: 11px;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 38px 15px;
          color: #91a9c0;
          text-align: center;
          font-size: 11px;
        }

        .empty-state strong {
          color: #edf5ff;
          font-size: 13px;
        }

        .empty-state p {
          max-width: 430px;
          margin: 0;
          line-height: 1.7;
        }

        .empty-icon {
          color: #70dfda;
          font-size: 30px;
        }

        .loader {
          width: 25px;
          height: 25px;
          border: 3px solid #31536a;
          border-top-color: #70dfda;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .timeline {
          display: grid;
          gap: 11px;
        }

        .audit-card {
          display: grid;
          grid-template-columns: 13px minmax(0, 1fr);
          gap: 12px;
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #102238;
        }

        .audit-indicator {
          display: flex;
          justify-content: center;
          padding-top: 6px;
        }

        .dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
        }

        .verified-dot {
          background: #72e4bd;
          box-shadow: 0 0 12px #72e4bd66;
        }

        .unverified-dot {
          background: #ff9ba8;
          box-shadow: 0 0 12px #ff9ba866;
        }

        .audit-content {
          min-width: 0;
        }

        .audit-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 14px;
        }

        .audit-heading h4 {
          margin: 8px 0 3px;
          color: #edf5ff;
          font-size: 14px;
          overflow-wrap: anywhere;
        }

        .audit-heading p {
          margin: 0;
          color: #91a9c0;
          font-size: 10px;
        }

        .audit-heading time {
          flex-shrink: 0;
          color: #91a9c0;
          font-size: 9px;
          text-align: right;
        }

        .status {
          display: inline-block;
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 850;
        }

        .verified-status {
          background: #123d36;
          color: #72e4bd;
        }

        .unverified-status {
          background: #49252e;
          color: #ff9ba8;
        }

        .details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
        }

        .details-grid > div {
          display: grid;
          gap: 5px;
          min-width: 0;
          padding: 10px;
          border: 1px solid #263e57;
          border-radius: 9px;
          background: #0b192b;
        }

        .details-grid span,
        .reason span {
          color: #8faac1;
          font-size: 9px;
        }

        .details-grid strong {
          color: #e8f5ff;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .reason {
          display: grid;
          gap: 6px;
          margin-top: 10px;
          padding: 11px;
          border: 1px solid #31536a;
          border-radius: 9px;
          background: #0b192b;
        }

        .reason p {
          margin: 0;
          color: #c0d0df;
          font-size: 10px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .record-id {
          margin-top: 10px;
          color: #6f879f;
          font-size: 8px;
          overflow-wrap: anywhere;
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          margin-top: 20px;
          color: #9bb1c8;
          font-size: 10px;
        }

        .audit-note {
          margin: 13px 2px;
          color: #8198b0;
          font-size: 9px;
          line-height: 1.7;
        }

        @media (max-width: 700px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .hero {
            padding: 18px;
          }

          .hero-icon {
            width: 52px;
            height: 52px;
            font-size: 27px;
          }

          .audit-panel {
            padding: 13px;
          }
        }

        @media (max-width: 480px) {
          .audit-heading {
            flex-direction: column;
          }

          .audit-heading time {
            text-align: left;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

          .search-form {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .loader {
            animation: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
