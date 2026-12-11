
"use client";

import { useCallback, useEffect, useState } from "react";

type Tab = "reviews" | "reports";

type ProductInfo = {
  id: string;
  name: string;
  slug: string;
  type?: string;
};

type Review = {
  id: string;
  reviewerName: string;
  rating: number;
  title: string | null;
  comment: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminReply: string | null;
  createdAt: string;
  product: ProductInfo;
};

type Report = {
  id: string;
  reporterName: string | null;
  reporterEmail: string | null;
  reason: string;
  message: string | null;
  status: "PENDING" | "REVIEWING" | "RESOLVED" | "DISMISSED";
  adminNotes: string | null;
  createdAt: string;
  product: ProductInfo;
};

type Stats = {
  total: number;
  pending: number;
  approved?: number;
  rejected?: number;
  reviewing?: number;
  resolved?: number;
  dismissed?: number;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  reviews?: Review[];
  reports?: Report[];
  stats?: Stats;
  pagination?: {
    page: number;
    total: number;
    totalPages: number;
  };
};

const REVIEW_STATUSES = [
  "ALL",
  "PENDING",
  "APPROVED",
  "REJECTED",
];

const REPORT_STATUSES = [
  "ALL",
  "PENDING",
  "REVIEWING",
  "RESOLVED",
  "DISMISSED",
];

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export default function AdminModeration() {
  const [tab, setTab] = useState<Tab>("reviews");
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [replyDrafts, setReplyDrafts] = useState<
    Record<string, string>
  >({});

  const [noteDrafts, setNoteDrafts] = useState<
    Record<string, string>
  >({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });

      if (status !== "ALL") {
        params.set("status", status);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const endpoint =
        tab === "reviews"
          ? "/api/admin/reviews"
          : "/api/admin/reports";

      const response = await fetch(
        `${endpoint}?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not load moderation data."
        );
      }

      setReviews(data.reviews || []);
      setReports(data.reports || []);
      setStats(data.stats || null);
      setTotalPages(
        Math.max(1, data.pagination?.totalPages || 1)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [tab, status, search, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  function changeTab(nextTab: Tab) {
    setTab(nextTab);
    setStatus("ALL");
    setPage(1);
    setNotice("");
  }

  async function updateRecord(
    kind: Tab,
    id: string,
    payload: Record<string, unknown>
  ) {
    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const endpoint =
        kind === "reviews"
          ? "/api/admin/reviews"
          : "/api/admin/reports";

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ id, ...payload }),
      });

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not update this item."
        );
      }

      setNotice("Changes saved successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Update failed."
      );
    } finally {
      setWorkingId("");
    }
  }

  async function deleteRecord(kind: Tab, id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this item?"
    );

    if (!confirmed) return;

    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const endpoint =
        kind === "reviews"
          ? "/api/admin/reviews"
          : "/api/admin/reports";

      const response = await fetch(endpoint, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ id }),
      });

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not delete this item."
        );
      }

      setNotice("Item deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Delete failed."
      );
    } finally {
      setWorkingId("");
    }
  }

  const currentItems =
    tab === "reviews" ? reviews : reports;

  return (
    <main className="moderation">
      <header className="hero">
        <div>
          <span className="eyebrow">ADMIN CONTROL CENTER</span>
          <h1>Moderation Center</h1>
          <p>
            Review user feedback, manage product reports and
            keep the platform trustworthy.
          </p>
        </div>

        <button
          className="refresh"
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </header>

      <section className="stats">
        <article className="stat-card">
          <span>Total</span>
          <strong>{stats?.total ?? "—"}</strong>
        </article>

        <article className="stat-card pending">
          <span>Pending</span>
          <strong>{stats?.pending ?? "—"}</strong>
        </article>

        {tab === "reviews" ? (
          <>
            <article className="stat-card approved">
              <span>Approved</span>
              <strong>{stats?.approved ?? "—"}</strong>
            </article>
            <article className="stat-card rejected">
              <span>Rejected</span>
              <strong>{stats?.rejected ?? "—"}</strong>
            </article>
          </>
        ) : (
          <>
            <article className="stat-card approved">
              <span>Resolved</span>
              <strong>{stats?.resolved ?? "—"}</strong>
            </article>
            <article className="stat-card rejected">
              <span>Dismissed</span>
              <strong>{stats?.dismissed ?? "—"}</strong>
            </article>
          </>
        )}
      </section>

      <nav className="tabs">
        <button
          type="button"
          className={tab === "reviews" ? "active" : ""}
          onClick={() => changeTab("reviews")}
        >
          ★ Product Reviews
        </button>

        <button
          type="button"
          className={tab === "reports" ? "active" : ""}
          onClick={() => changeTab("reports")}
        >
          ⚑ Product Reports
        </button>
      </nav>

      <section className="toolbar">
        <input
          type="search"
          placeholder={
            tab === "reviews"
              ? "Search reviewer, review or product..."
              : "Search reporter, message or product..."
          }
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          {(tab === "reviews"
            ? REVIEW_STATUSES
            : REPORT_STATUSES
          ).map((item) => (
            <option value={item} key={item}>
              {item === "ALL" ? "All statuses" : statusLabel(item)}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="message error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="message success" role="status">
          {notice}
        </div>
      )}

      <section className="records">
        {loading ? (
          <div className="empty">Loading moderation data...</div>
        ) : currentItems.length === 0 ? (
          <div className="empty">
            <span>✦</span>
            <strong>No records found</strong>
            <p>Try changing the search or status filter.</p>
          </div>
        ) : tab === "reviews" ? (
          reviews.map((review) => (
            <article className="record" key={review.id}>
              <div className="record-top">
                <div>
                  <span className="record-type">PRODUCT REVIEW</span>
                  <h3>{review.title || "Untitled review"}</h3>
                </div>
                <span className={`status ${review.status.toLowerCase()}`}>
                  {statusLabel(review.status)}
                </span>
              </div>

              <div className="product-line">
                <strong>{review.product.name}</strong>
                <span>{formatDate(review.createdAt)}</span>
              </div>

              <div className="reviewer">
                <strong>{review.reviewerName}</strong>
                <span>
                  {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                  {"☆".repeat(Math.max(0, 5 - Math.min(5, review.rating)))}
                </span>
              </div>

              <p className="record-message">{review.comment}</p>

              <label className="field-label" htmlFor={`reply-${review.id}`}>
                Admin reply
              </label>

              <textarea
                id={`reply-${review.id}`}
                value={
                  replyDrafts[review.id] ??
                  review.adminReply ??
                  ""
                }
                onChange={(event) =>
                  setReplyDrafts((current) => ({
                    ...current,
                    [review.id]: event.target.value,
                  }))
                }
                placeholder="Write a response (optional)..."
                rows={3}
                maxLength={5000}
              />

              <div className="actions">
                <button
                  type="button"
                  className="primary"
                  disabled={workingId === review.id}
                  onClick={() =>
                    void updateRecord("reviews", review.id, {
                      status: "APPROVED",
                    })
                  }
                >
                  Approve
                </button>

                <button
                  type="button"
                  className="secondary"
                  disabled={workingId === review.id}
                  onClick={() =>
                    void updateRecord("reviews", review.id, {
                      status: "REJECTED",
                    })
                  }
                >
                  Reject
                </button>

                <button
                  type="button"
                  className="secondary"
                  disabled={workingId === review.id}
                  onClick={() =>
                    void updateRecord("reviews", review.id, {
                      adminReply:
                        replyDrafts[review.id] ??
                        review.adminReply ??
                        "",
                    })
                  }
                >
                  Save Reply
                </button>

                <button
                  type="button"
                  className="danger"
                  disabled={workingId === review.id}
                  onClick={() =>
                    void deleteRecord("reviews", review.id)
                  }
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        ) : (
          reports.map((report) => (
            <article className="record" key={report.id}>
              <div className="record-top">
                <div>
                  <span className="record-type">PRODUCT REPORT</span>
                  <h3>{statusLabel(report.reason)}</h3>
                </div>
                <span className={`status ${report.status.toLowerCase()}`}>
                  {statusLabel(report.status)}
                </span>
              </div>

              <div className="product-line">
                <strong>{report.product.name}</strong>
                <span>{formatDate(report.createdAt)}</span>
              </div>

              <div className="reporter">
                <strong>
                  {report.reporterName || "Anonymous reporter"}
                </strong>
                {report.reporterEmail && (
                  <span>{report.reporterEmail}</span>
                )}
              </div>

              <p className="record-message">
                {report.message || "No additional details provided."}
              </p>

              <label className="field-label" htmlFor={`notes-${report.id}`}>
                Internal admin notes
              </label>

              <textarea
                id={`notes-${report.id}`}
                value={
                  noteDrafts[report.id] ??
                  report.adminNotes ??
                  ""
                }
                onChange={(event) =>
                  setNoteDrafts((current) => ({
                    ...current,
                    [report.id]: event.target.value,
                  }))
                }
                placeholder="Add internal notes..."
                rows={3}
                maxLength={5000}
              />

              <div className="actions">
                <button
                  type="button"
                  className="primary"
                  disabled={workingId === report.id}
                  onClick={() =>
                    void updateRecord("reports", report.id, {
                      status: "REVIEWING",
                    })
                  }
                >
                  Review
                </button>

                <button
                  type="button"
                  className="primary"
                  disabled={workingId === report.id}
                  onClick={() =>
                    void updateRecord("reports", report.id, {
                      status: "RESOLVED",
                    })
                  }
                >
                  Resolve
                </button>

                <button
                  type="button"
                  className="secondary"
                  disabled={workingId === report.id}
                  onClick={() =>
                    void updateRecord("reports", report.id, {
                      status: "DISMISSED",
                    })
                  }
                >
                  Dismiss
                </button>

                <button
                  type="button"
                  className="secondary"
                  disabled={workingId === report.id}
                  onClick={() =>
                    void updateRecord("reports", report.id, {
                      adminNotes:
                        noteDrafts[report.id] ??
                        report.adminNotes ??
                        "",
                    })
                  }
                >
                  Save Notes
                </button>

                <button
                  type="button"
                  className="danger"
                  disabled={workingId === report.id}
                  onClick={() =>
                    void deleteRecord("reports", report.id)
                  }
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      <footer className="pagination">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
        >
          ← Previous
        </button>

        <span>
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() =>
            setPage((current) => Math.min(totalPages, current + 1))
          }
        >
          Next →
        </button>
      </footer>

      <style jsx>{`
        .moderation {
          display: grid;
          gap: 18px;
          width: 100%;
          color: #eaf4ff;
        }

        .hero {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          padding: 23px;
          border: 1px solid #28465e;
          border-radius: 18px;
          background:
            radial-gradient(circle at 90% 10%, #16b9c51c, transparent 38%),
            linear-gradient(130deg, #10243c, #0b192b);
        }

        .eyebrow,
        .record-type {
          color: #5edbdc;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.3px;
        }

        .hero h1 {
          margin: 8px 0;
          font-size: clamp(22px, 4vw, 29px);
        }

        .hero p {
          margin: 0;
          max-width: 620px;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.8;
        }

        button,
        input,
        select,
        textarea {
          font: inherit;
        }

        button {
          cursor: pointer;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.48;
        }

        .refresh,
        .pagination button {
          padding: 10px 13px;
          border: 1px solid #31536b;
          border-radius: 9px;
          background: #122b41;
          color: #9de8e8;
          font-size: 11px;
          font-weight: 800;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .stat-card {
          display: grid;
          gap: 9px;
          padding: 15px;
          border: 1px solid #293f56;
          border-radius: 13px;
          background: #0e1d30;
        }

        .stat-card span {
          color: #91a8c0;
          font-size: 10px;
        }

        .stat-card strong {
          font-size: 23px;
        }

        .pending strong { color: #f0c36c; }
        .approved strong { color: #65dca7; }
        .rejected strong { color: #f18b91; }

        .tabs {
          display: flex;
          gap: 8px;
          border-bottom: 1px solid #293e55;
        }

        .tabs button {
          padding: 12px 15px;
          border: 0;
          border-bottom: 2px solid transparent;
          background: transparent;
          color: #91a8c0;
          font-size: 11px;
          font-weight: 800;
        }

        .tabs button.active {
          border-bottom-color: #22d3ee;
          color: #a8f2f5;
        }

        .toolbar {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 180px;
          gap: 10px;
        }

        .toolbar input,
        .toolbar select,
        .records textarea {
          width: 100%;
          padding: 11px 12px;
          border: 1px solid #31506a;
          border-radius: 9px;
          outline: none;
          background: #0c1b2e;
          color: #eaf4ff;
          font-size: 12px;
        }

        .toolbar input:focus,
        .toolbar select:focus,
        .records textarea:focus {
          border-color: #22d3ee;
        }

        .message {
          padding: 12px 14px;
          border-radius: 9px;
          font-size: 12px;
        }

        .message.error {
          color: #ffabb1;
          background: #3a1d2a;
        }

        .message.success {
          color: #8fe2c3;
          background: #12372f;
        }

        .records {
          display: grid;
          gap: 13px;
        }

        .record {
          display: grid;
          gap: 12px;
          padding: 17px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #0d1d30;
          overflow-wrap: anywhere;
        }

        .record-top,
        .product-line,
        .reviewer,
        .reporter {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .record h3 {
          margin: 6px 0 0;
          font-size: 15px;
        }

        .status {
          padding: 5px 9px;
          border-radius: 20px;
          background: #24384d;
          color: #c4d5e5;
          font-size: 9px;
          font-weight: 800;
        }

        .status.approved,
        .status.resolved {
          color: #8fe2c3;
          background: #12372f;
        }

        .status.rejected,
        .status.dismissed {
          color: #ffabb1;
          background: #3a1d2a;
        }

        .record-message {
          margin: 0;
          color: #c1d1e0;
          font-size: 12px;
          line-height: 1.8;
          white-space: pre-wrap;
        }

        .product-line,
        .reviewer,
        .reporter {
          color: #9db2c9;
          font-size: 11px;
        }

        .field-label {
          color: #bcd0e3;
          font-size: 11px;
          font-weight: 700;
        }

        .records textarea {
          resize: vertical;
          min-height: 75px;
          line-height: 1.6;
        }

        .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .actions button {
          padding: 9px 12px;
          border: 1px solid #31536b;
          border-radius: 8px;
          background: #122b41;
          color: #c6e5f0;
          font-size: 10px;
          font-weight: 800;
        }

        .actions .primary {
          border-color: #23758a;
          background: #123c50;
          color: #a8f2f5;
        }

        .actions .danger {
          border-color: #8b3b4a;
          background: #3b1c2a;
          color: #ffabb1;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 35px 15px;
          border: 1px dashed #31506a;
          border-radius: 13px;
          color: #9db2c9;
          text-align: center;
          font-size: 12px;
        }

        .empty p {
          margin: 0;
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          color: #9db2c9;
          font-size: 11px;
        }

        @media (max-width: 600px) {
          .stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .toolbar {
            grid-template-columns: 1fr;
          }

          .hero {
            flex-direction: column;
            padding: 17px;
          }

          .record {
            padding: 13px;
          }
        }
      `}</style>
    </main>
  );
}
