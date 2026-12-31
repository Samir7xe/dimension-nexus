"use client";

import { useCallback, useEffect, useState } from "react";
import ProductWishlistButton from "@/components/ProductWishlistButton";

type Review = {
  id: string;
  reviewerName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  adminReply: string | null;
  createdAt: string;
};

type Props = {
  slug: string;
  productName: string;
};

const REPORT_REASONS = [
  { value: "BROKEN_LINK", label: "Broken download or link" },
  { value: "INCORRECT_INFORMATION", label: "Incorrect information" },
  { value: "SECURITY_CONCERN", label: "Security concern" },
  { value: "COPYRIGHT", label: "Copyright issue" },
  { value: "INAPPROPRIATE_CONTENT", label: "Inappropriate content" },
  { value: "OTHER", label: "Other" },
];

function getVisitorId(): string {
  try {
    const key = "dimension_nexus_visitor";
    let id = localStorage.getItem(key);

    if (!id || !/^[a-zA-Z0-9_-]{8,100}$/.test(id)) {
      id = `dn_${crypto.randomUUID().replace(/-/g, "")}`;
      localStorage.setItem(key, id);
    }

    return id;
  } catch {
    return "";
  }
}

export default function ProductEngagement({
  slug,
  productName,
}: Props) {
  const [visitorId, setVisitorId] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [reviewName, setReviewName] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("BROKEN_LINK");
  const [reportName, setReportName] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportMessage, setReportMessage] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");

  useEffect(() => {
    setVisitorId(getVisitorId());
  }, []);

  const loadReviews = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(slug)}/reviews?page=1&limit=20`,
          {
            cache: "no-store",
            signal,
          }
        );

        const data = await response.json();

        if (signal.aborted) return;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load reviews.");
        }

        setReviews(data.reviews || []);
        setAverageRating(Number(data.summary?.averageRating) || 0);
        setTotalReviews(Number(data.summary?.totalReviews) || 0);
      } catch (err) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        setError(
          err instanceof Error ? err.message : "Could not load reviews."
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [slug]
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadReviews(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadReviews]);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!reviewName.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!reviewTitle.trim() && !reviewComment.trim()) {
      setError("Please write a title or review.");
      return;
    }

    if (!visitorId) {
      setError("Browser storage is unavailable. Please enable site storage.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewerName: reviewName.trim(),
            rating,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
            visitorId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Review submission failed.");
      }

      setMessage(
        data.message ||
          "Your review has been submitted for admin approval."
      );

      setReviewName("");
      setRating(5);
      setReviewTitle("");
      setReviewComment("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Review submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReportFeedback("");
    setError("");

    if (!visitorId) {
      setReportFeedback("Browser storage is unavailable.");
      return;
    }

    setReportSubmitting(true);

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason,
            reporterName: reportName.trim(),
            reporterEmail: reportEmail.trim(),
            message: reportMessage.trim(),
            visitorId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Report submission failed.");
      }

      setReportFeedback(
        data.message || "Your report has been submitted."
      );

      setReportName("");
      setReportEmail("");
      setReportMessage("");
    } catch (err) {
      setReportFeedback(
        err instanceof Error ? err.message : "Report submission failed."
      );
    } finally {
      setReportSubmitting(false);
    }
  }

  async function shareProduct() {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: productName,
          text: `Check out ${productName} on Dimension Nexus.`,
          url,
        });
        return;
      }

      await navigator.clipboard.writeText(url);
      setMessage("Product link copied successfully.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Could not share the product link.");
    }
  }

  return (
    <section className="engagement-section">
      <div className="engagement-heading">
        <span className="engagement-eyebrow">COMMUNITY</span>
        <h2>Reviews & Community</h2>
        <p>
          Share your experience and help others discover this product.
        </p>
      </div>

      <div className="engagement-summary">
        <div className="rating-number">
          <strong>{averageRating.toFixed(1)}</strong>
          <span>★</span>
        </div>

        <div>
          <div
            className="rating-stars"
            aria-label={`${averageRating} out of 5 stars`}
          >
            {"★".repeat(Math.round(averageRating))}
            {"☆".repeat(5 - Math.round(averageRating))}
          </div>

          <p>
            {totalReviews} approved{" "}
            {totalReviews === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>

      <div className="engagement-actions">
        <ProductWishlistButton
          slug={slug}
          productName={productName}
        />

        <button
          type="button"
          className="engagement-button share-button"
          onClick={shareProduct}
        >
          Share Product
        </button>

        <button
          type="button"
          className="engagement-button report-button"
          onClick={() => {
            setShowReport((current) => !current);
            setReportFeedback("");
          }}
        >
          {showReport ? "Close Report" : "Report a Problem"}
        </button>
      </div>

      {message && (
        <p className="engagement-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="engagement-error" role="alert">
          {error}
        </p>
      )}

      {showReport && (
        <form className="engagement-form" onSubmit={submitReport}>
          <h3>Report this product</h3>
          <p>
            Tell us if you find incorrect information, a broken link,
            or another problem.
          </p>

          <label htmlFor="report-reason">Reason</label>
          <select
            id="report-reason"
            value={reportReason}
            onChange={(event) => setReportReason(event.target.value)}
            required
          >
            {REPORT_REASONS.map((reason) => (
              <option key={reason.value} value={reason.value}>
                {reason.label}
              </option>
            ))}
          </select>

          <label htmlFor="report-name">Your name (optional)</label>
          <input
            id="report-name"
            value={reportName}
            onChange={(event) => setReportName(event.target.value)}
            maxLength={80}
            placeholder="Your name"
          />

          <label htmlFor="report-email">Email (optional)</label>
          <input
            id="report-email"
            type="email"
            value={reportEmail}
            onChange={(event) => setReportEmail(event.target.value)}
            maxLength={254}
            placeholder="you@example.com"
          />

          <label htmlFor="report-message">Additional details</label>
          <textarea
            id="report-message"
            value={reportMessage}
            onChange={(event) => setReportMessage(event.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Describe the problem..."
          />

          {reportFeedback && (
            <p
              className={
                reportFeedback.toLowerCase().includes("success") ||
                reportFeedback.toLowerCase().includes("thank")
                  ? "engagement-success"
                  : "engagement-error"
              }
              role="status"
            >
              {reportFeedback}
            </p>
          )}

          <button
            type="submit"
            className="engagement-button submit-button"
            disabled={reportSubmitting}
          >
            {reportSubmitting ? "Submitting..." : "Submit Report"}
          </button>
        </form>
      )}

      <div className="review-area">
        <h3>Write a Review</h3>
        <p>
          Reviews are checked by the admin before appearing publicly.
        </p>

        <form className="engagement-form" onSubmit={submitReview}>
          <label htmlFor="review-name">Your name</label>
          <input
            id="review-name"
            value={reviewName}
            onChange={(event) => setReviewName(event.target.value)}
            maxLength={80}
            required
            placeholder="Enter your name"
          />

          <label>Your rating</label>
          <div className="rating-picker">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                className={value <= rating ? "selected" : ""}
                onClick={() => setRating(value)}
                aria-label={`Rate ${value} out of 5`}
                aria-pressed={rating === value}
              >
                ★
              </button>
            ))}
          </div>

          <label htmlFor="review-title">Review title (optional)</label>
          <input
            id="review-title"
            value={reviewTitle}
            onChange={(event) => setReviewTitle(event.target.value)}
            maxLength={120}
            placeholder="A short title"
          />

          <label htmlFor="review-comment">Your review</label>
          <textarea
            id="review-comment"
            value={reviewComment}
            onChange={(event) => setReviewComment(event.target.value)}
            maxLength={3000}
            rows={5}
            placeholder="Write about your experience..."
          />

          <button
            type="submit"
            className="engagement-button submit-button"
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </div>

      <div className="reviews-list">
        <h3>Community Reviews</h3>

        {loading ? (
          <p className="review-empty">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="review-empty">
            No approved reviews yet. Be the first to share your experience.
          </p>
        ) : (
          reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card-top">
                <strong>{review.reviewerName}</strong>
                <span className="review-card-stars">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </span>
              </div>

              {review.title && <h4>{review.title}</h4>}
              {review.comment && <p>{review.comment}</p>}

              <time dateTime={review.createdAt}>
                {new Date(review.createdAt).toLocaleDateString()}
              </time>

              {review.adminReply && (
                <div className="admin-reply">
                  <strong>Admin response</strong>
                  <p>{review.adminReply}</p>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      <style jsx>{`
        .engagement-section {
          width: 100%;
          margin: 36px auto 0;
          color: var(--text);
        }

        .engagement-heading {
          margin-bottom: 20px;
        }

        .engagement-eyebrow {
          color: var(--cyan);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .engagement-heading h2 {
          margin: 8px 0;
          color: var(--text);
          font-size: clamp(23px, 4vw, 30px);
        }

        .engagement-heading p,
        .review-area > p,
        .engagement-form > p {
          color: var(--muted);
          line-height: 1.6;
        }

        .engagement-summary {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 20px;
          border: 1px solid var(--line);
          border-radius: 15px;
          background: var(--panel);
        }

        .rating-number strong {
          display: block;
          color: var(--text);
          font-size: 38px;
        }

        .rating-number span,
        .rating-stars,
        .review-card-stars {
          color: #d9a72e;
        }

        .engagement-summary p {
          margin: 5px 0 0;
          color: var(--muted);
        }

        .engagement-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin: 18px 0;
        }

        .engagement-button {
          min-height: 44px;
          padding: 10px 17px;
          border: 1px solid transparent;
          border-radius: 9px;
          font: inherit;
          font-weight: 700;
          cursor: pointer;
          touch-action: manipulation;
          transition: opacity .2s ease, transform .2s ease,
            border-color .2s ease;
        }

        .engagement-button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .engagement-button:active:not(:disabled) {
          transform: scale(.98);
        }

        .engagement-button:disabled {
          cursor: not-allowed;
          opacity: .6;
        }

        .engagement-button:focus-visible,
        .rating-picker button:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .share-button,
        .submit-button {
          color: #04131b;
          background: var(--cyan);
        }

        .report-button {
          color: var(--text);
          background: var(--bg-soft);
          border-color: var(--line);
        }

        .review-area,
        .reviews-list {
          margin-top: 30px;
        }

        .review-area h3,
        .reviews-list h3,
        .engagement-form h3 {
          margin-bottom: 8px;
          color: var(--text);
          font-size: 20px;
        }

        .engagement-form {
          display: grid;
          gap: 10px;
          margin-top: 16px;
          padding: 20px;
          border: 1px solid var(--line);
          border-radius: 14px;
          background: var(--panel);
        }

        .engagement-form label {
          margin-top: 5px;
          color: var(--text);
          font-size: 13px;
          font-weight: 700;
        }

        .engagement-form input,
        .engagement-form textarea,
        .engagement-form select {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          padding: 12px;
          color: var(--text);
          border: 1px solid var(--line);
          border-radius: 8px;
          background: var(--bg-soft);
          font: inherit;
        }

        .engagement-form input::placeholder,
        .engagement-form textarea::placeholder {
          color: var(--muted);
          opacity: .8;
        }

        .engagement-form input:focus,
        .engagement-form textarea:focus,
        .engagement-form select:focus {
          outline: 2px solid var(--cyan);
          outline-offset: 1px;
        }

        .rating-picker {
          display: flex;
          gap: 8px;
        }

        .rating-picker button {
          padding: 2px;
          border: 0;
          color: var(--muted);
          background: transparent;
          font-size: 30px;
          cursor: pointer;
          touch-action: manipulation;
        }

        .rating-picker button.selected {
          color: #d9a72e;
        }

        .reviews-list {
          display: grid;
          gap: 13px;
        }

        .review-card {
          padding: 17px;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: var(--panel);
        }

        .review-card-top {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
          color: var(--text);
        }

        .review-card h4 {
          margin: 12px 0 5px;
          color: var(--text);
        }

        .review-card p {
          color: var(--muted);
          line-height: 1.65;
          overflow-wrap: anywhere;
        }

        .review-card time {
          color: var(--muted);
          font-size: 12px;
        }

        .admin-reply {
          margin-top: 14px;
          padding: 12px;
          border-left: 3px solid var(--cyan);
          border-radius: 5px;
          background: var(--bg-soft);
        }

        .admin-reply strong {
          color: var(--cyan);
          font-size: 13px;
        }

        .admin-reply p {
          margin-bottom: 0;
        }

        .review-empty {
          padding: 18px;
          color: var(--muted);
          border: 1px dashed var(--line);
          border-radius: 10px;
        }

        .engagement-success {
          padding: 12px;
          color: var(--green);
          border: 1px solid color-mix(in srgb, var(--green) 35%, transparent);
          border-radius: 8px;
          background: color-mix(in srgb, var(--green) 9%, var(--panel));
        }

        .engagement-error {
          padding: 12px;
          color: #d94848;
          border: 1px solid color-mix(in srgb, #d94848 35%, transparent);
          border-radius: 8px;
          background: color-mix(in srgb, #d94848 8%, var(--panel));
        }

        @media (max-width: 520px) {
          .engagement-form {
            padding: 14px;
          }

          .engagement-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .engagement-button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .engagement-button {
            transition: none;
          }

          .engagement-button:hover:not(:disabled),
          .engagement-button:active:not(:disabled) {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}
