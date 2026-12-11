"use client";

import { useEffect, useState } from "react";

type Props = {
  slug: string;
  productName?: string;
};

type WishlistResponse = {
  success?: boolean;
  isWishlisted?: boolean;
  total?: number;
  message?: string;
};

function getVisitorId() {
  const storageKey = "dimension_nexus_visitor_id";

  let visitorId = localStorage.getItem(storageKey);

  if (!visitorId || !/^[a-zA-Z0-9_-]{8,100}$/.test(visitorId)) {
    visitorId =
      "visitor_" +
      crypto.randomUUID().replace(/-/g, "");

    localStorage.setItem(storageKey, visitorId);
  }

  return visitorId;
}

export default function ProductWishlistButton({
  slug,
  productName,
}: Props) {
  const [visitorId, setVisitorId] = useState("");
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setVisitorId(getVisitorId());
  }, []);

  useEffect(() => {
    if (!visitorId || !slug) return;

    const controller = new AbortController();

    async function loadStatus() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(slug)}/wishlist?visitorId=${encodeURIComponent(visitorId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data =
          (await response.json()) as WishlistResponse;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load wishlist status."
          );
        }

        setIsWishlisted(Boolean(data.isWishlisted));
        setTotal(Number(data.total) || 0);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStatus();

    return () => controller.abort();
  }, [slug, visitorId]);

  async function toggleWishlist() {
    if (!visitorId || saving || loading) return;

    setSaving(true);
    setError("");

    const nextState = !isWishlisted;

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/wishlist`,
        {
          method: nextState ? "POST" : "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ visitorId }),
        }
      );

      const data =
        (await response.json()) as WishlistResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Wishlist update failed."
        );
      }

      setIsWishlisted(Boolean(data.isWishlisted));
      setTotal(Number(data.total) || 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update wishlist."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="wishlist-wrapper">
      <button
        type="button"
        className={`wishlist-button ${isWishlisted ? "saved" : ""}`}
        onClick={toggleWishlist}
        disabled={loading || saving || !visitorId}
        aria-pressed={isWishlisted}
        aria-label={
          isWishlisted
            ? "Remove from wishlist"
            : "Add to wishlist"
        }
        title={
          productName
            ? `${productName} wishlist`
            : "Product wishlist"
        }
      >
        <span className="heart-icon" aria-hidden="true">
          {isWishlisted ? "♥" : "♡"}
        </span>

        <span>
          {loading
            ? "Loading..."
            : saving
              ? "Updating..."
              : isWishlisted
                ? "Saved"
                : "Add to Wishlist"}
        </span>

        <span className="wishlist-total">
          {total}
        </span>
      </button>

      {error && (
        <p className="wishlist-error" role="status">
          {error}
        </p>
      )}

      <style jsx>{`
        .wishlist-wrapper {
          display: inline-flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
          max-width: 100%;
        }

        .wishlist-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 42px;
          padding: 10px 15px;
          border: 1px solid rgba(83, 202, 213, 0.35);
          border-radius: 12px;
          background: #10263d;
          color: #dceeff;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.2s ease;
        }

        .wishlist-button:hover:not(:disabled) {
          transform: translateY(-1px);
          border-color: #55d5d7;
          background: #15334d;
        }

        .wishlist-button.saved {
          border-color: rgba(239, 91, 139, 0.55);
          background: rgba(151, 43, 85, 0.16);
          color: #ff9cba;
        }

        .wishlist-button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .heart-icon {
          font-size: 18px;
          line-height: 1;
        }

        .wishlist-total {
          min-width: 22px;
          padding: 3px 6px;
          border-radius: 7px;
          background: rgba(95, 177, 196, 0.13);
          color: #9edce7;
          font-size: 10px;
          text-align: center;
        }

        .wishlist-error {
          margin: 0;
          color: #ff9b9b;
          font-size: 11px;
          line-height: 1.5;
        }

        @media (prefers-reduced-motion: reduce) {
          .wishlist-button {
            transition: none;
          }

          .wishlist-button:hover:not(:disabled) {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}
