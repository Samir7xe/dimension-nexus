"use client";

import { useCallback, useEffect, useState } from "react";

type ProductUpdatesProps = {
  slug: string;
  productType: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  isWishlisted?: boolean;
  total?: number;
  isSubscribed?: boolean;
  latestVersion?: {
    versionName: string;
    versionCode: number;
    forceUpdate: boolean;
    minSupportedVersionCode: number | null;
    publishedAt: string | null;
    downloadUrl: string;
  } | null;
  totalVersions?: number;
  hasMore?: boolean;
  versions?: Array<{
    id: string;
    versionName: string;
    versionCode: number;
    fileName: string;
    fileSize: string | null;
    releaseNotes: string | null;
    isLatest: boolean;
    forceUpdate: boolean;
    publishedAt: string | null;
    downloadUrl: string;
    downloadCount: number;
  }>;
};

const VISITOR_KEY = "dimension_nexus_visitor";

function getVisitorId() {
  try {
    let visitorId = localStorage.getItem(VISITOR_KEY);

    if (!visitorId) {
      visitorId = `dn_${crypto.randomUUID().replace(/-/g, "")}`;
      localStorage.setItem(VISITOR_KEY, visitorId);
    }

    return visitorId;
  } catch {
    return null;
  }
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatFileSize(value: string | null) {
  if (!value) return "Size unavailable";

  const bytes = Number(value);

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Size unavailable";
  }

  const units = ["Bytes", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;

  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }

  return `${size.toFixed(unit === 0 ? 0 : 2)} ${units[unit]}`;
}

export default function ProductUpdates({
  slug,
  productType,
}: ProductUpdatesProps) {
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistTotal, setWishlistTotal] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState("");
  const [versions, setVersions] = useState<ApiResponse["versions"]>([]);
  const [latestVersion, setLatestVersion] =
    useState<ApiResponse["latestVersion"]>(null);
  const [totalVersions, setTotalVersions] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isApk = productType === "ANDROID_APK";

  const loadVisitorData = useCallback(async (id: string) => {
    try {
      const [wishlistResponse, updateResponse] = await Promise.all([
        fetch(
          `/api/products/${encodeURIComponent(slug)}/wishlist?visitorId=${encodeURIComponent(id)}`,
          { cache: "no-store" }
        ),
        fetch(
          `/api/products/${encodeURIComponent(slug)}/updates?visitorId=${encodeURIComponent(id)}`,
          { cache: "no-store" }
        ),
      ]);

      const wishlistData =
        (await wishlistResponse.json()) as ApiResponse;
      const updateData =
        (await updateResponse.json()) as ApiResponse;

      if (wishlistResponse.ok && wishlistData.success) {
        setWishlisted(Boolean(wishlistData.isWishlisted));
        setWishlistTotal(wishlistData.total ?? 0);
      }

      if (updateResponse.ok && updateData.success) {
        setSubscribed(Boolean(updateData.isSubscribed));
        setEmail(updateData.subscription?.email ?? "");
      }
    } catch {
      setError("Could not load your saved product preferences.");
    }
  }, [slug]);

  const loadVersions = useCallback(async () => {
    if (!isApk) return;

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/versions?limit=20`,
        { cache: "no-store" }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load version history.");
      }

      setVersions(data.versions ?? []);
      setLatestVersion(data.latestVersion ?? null);
      setTotalVersions(data.totalVersions ?? 0);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load APK version history."
      );
    }
  }, [slug, isApk]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const id = getVisitorId();

      if (!active) return;

      setVisitorId(id);

      if (!id) {
        setError("Browser storage is unavailable. Some features may not work.");
        setLoading(false);
        return;
      }

      await Promise.all([
        loadVisitorData(id),
        loadVersions(),
      ]);

      if (active) setLoading(false);
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [loadVisitorData, loadVersions]);

  async function toggleWishlist() {
    if (!visitorId || busy) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/wishlist`,
        {
          method: wishlisted ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId }),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Wishlist update failed.");
      }

      setWishlisted(Boolean(data.isWishlisted));
      setWishlistTotal(data.total ?? wishlistTotal);
      setMessage(
        data.message ||
          (data.isWishlisted
            ? "Product saved to your wishlist."
            : "Product removed from your wishlist.")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Wishlist update failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!visitorId || busy) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(slug)}/updates`,
        {
          method: subscribed ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            subscribed
              ? { visitorId }
              : { visitorId, email: email.trim() || null }
          ),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Subscription update failed.");
      }

      setSubscribed(Boolean(data.isSubscribed));
      setMessage(
        data.message ||
          (data.isSubscribed
            ? "You are now following product updates."
            : "You have unfollowed product updates.")
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Subscription update failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="product-updates-section">
      <div className="updates-heading">
        <span className="updates-eyebrow">YOUR PRODUCT SPACE</span>
        <h2>Stay Connected</h2>
        <p>Save this product and keep track of its updates.</p>
      </div>

      <div className="updates-action-grid">
        <article className="updates-card wishlist-card">
          <div className="updates-card-icon" aria-hidden="true">
            {wishlisted ? "♥" : "♡"}
          </div>

          <h3>Your Wishlist</h3>

          <p>
            {wishlistTotal.toLocaleString()} people saved this product.
          </p>

          <button
            type="button"
            className="updates-button"
            onClick={toggleWishlist}
            disabled={loading || busy || !visitorId}
          >
            {wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          </button>
        </article>

        <article className="updates-card subscription-card">
          <div className="updates-card-icon" aria-hidden="true">
            ♧
          </div>

          <h3>Product Updates</h3>

          <p>
            Follow this product to keep your update preference saved.
          </p>

          <form onSubmit={toggleSubscription}>
            {!subscribed && (
              <label className="updates-email-label">
                Email address (optional)
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  maxLength={254}
                  autoComplete="email"
                />
              </label>
            )}

            <button
              type="submit"
              className="updates-button"
              disabled={loading || busy || !visitorId}
            >
              {subscribed ? "Unfollow Updates" : "Follow Updates"}
            </button>
          </form>

          <small>
            This saves your subscription preference. Automatic email or
            push notifications require a separate notification service.
          </small>
        </article>
      </div>

      {message && (
        <p className="updates-message" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="updates-error" role="alert">
          {error}
        </p>
      )}

      {isApk && (
        <section className="version-history">
          <div className="version-heading">
            <div>
              <span className="updates-eyebrow">ANDROID APPLICATION</span>
              <h2>Version History</h2>
            </div>

            <span className="version-count">
              {totalVersions} versions
            </span>
          </div>

          {latestVersion && (
            <div className="latest-version-card">
              <span className="latest-label">LATEST VERSION</span>
              <h3>Version {latestVersion.versionName}</h3>
              <p>Version Code: {latestVersion.versionCode}</p>
              <p>
                Published: {formatDate(latestVersion.publishedAt)}
              </p>

              {latestVersion.forceUpdate && (
                <span className="force-update-label">
                  Update required
                </span>
              )}

              <a
                className="updates-button version-download"
                href={latestVersion.downloadUrl}
              >
                Download Latest Version
              </a>
            </div>
          )}

          {versions && versions.length > 0 ? (
            <div className="version-list">
              {versions.map((version) => (
                <article className="version-item" key={version.id}>
                  <div className="version-item-top">
                    <h3>Version {version.versionName}</h3>

                    {version.isLatest && (
                      <span className="latest-label">LATEST</span>
                    )}
                  </div>

                  <p>Version Code: {version.versionCode}</p>
                  <p>Released: {formatDate(version.publishedAt)}</p>
                  <p>File Size: {formatFileSize(version.fileSize)}</p>
                  <p>
                    Downloads: {version.downloadCount.toLocaleString()}
                  </p>

                  {version.forceUpdate && (
                    <span className="force-update-label">
                      Update required
                    </span>
                  )}

                  {version.releaseNotes && (
                    <div className="release-notes">
                      <strong>Release Notes</strong>
                      <p>{version.releaseNotes}</p>
                    </div>
                  )}

                  <a
                    className="version-download-link"
                    href={version.downloadUrl}
                  >
                    Download this version →
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <p className="version-empty">
              No published version history is available yet.
            </p>
          )}

          {hasMore && (
            <p className="version-more">
              More versions are available, but this view currently shows
              the latest 20 entries.
            </p>
          )}
        </section>
      )}

      <style jsx>{`
        .product-updates-section {
          width: 100%;
          margin-top: 38px;
          color: #e8f5ff;
        }

        .updates-heading {
          margin-bottom: 20px;
        }

        .updates-eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .updates-heading h2,
        .version-heading h2 {
          margin: 8px 0;
          font-size: clamp(22px, 4vw, 29px);
        }

        .updates-heading p,
        .updates-card p,
        .version-item p,
        .latest-version-card p {
          color: #9fb5c9;
          line-height: 1.6;
        }

        .updates-action-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .updates-card,
        .latest-version-card,
        .version-item {
          min-width: 0;
          padding: 20px;
          border: 1px solid #24465f;
          border-radius: 14px;
          background: #0b2035;
        }

        .updates-card-icon {
          color: #35d5e9;
          font-size: 29px;
        }

        .updates-card h3,
        .version-item h3,
        .latest-version-card h3 {
          margin: 8px 0;
        }

        .updates-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          min-height: 42px;
          padding: 10px 16px;
          border: 0;
          border-radius: 8px;
          color: #041725;
          background: #35d5e9;
          font: inherit;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .updates-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .updates-email-label {
          display: grid;
          gap: 7px;
          margin: 12px 0;
          color: #c8d9e8;
          font-size: 13px;
          font-weight: 700;
        }

        .updates-email-label input {
          width: 100%;
          min-width: 0;
          padding: 11px;
          border: 1px solid #31536e;
          border-radius: 8px;
          color: #e8f5ff;
          background: #07182a;
          font: inherit;
        }

        .subscription-card form {
          display: grid;
          gap: 10px;
        }

        .subscription-card small {
          display: block;
          margin-top: 12px;
          color: #829db3;
          line-height: 1.5;
        }

        .updates-message,
        .updates-error {
          margin-top: 15px;
          padding: 12px;
          border-radius: 8px;
        }

        .updates-message {
          color: #9af0c1;
          border: 1px solid #226c51;
          background: #0c3028;
        }

        .updates-error {
          color: #ffb4b4;
          border: 1px solid #824343;
          background: #351c25;
        }

        .version-history {
          margin-top: 38px;
        }

        .version-heading {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .version-count {
          color: #9fb5c9;
          font-size: 13px;
        }

        .latest-version-card {
          margin-bottom: 16px;
          border-color: #24758a;
          background: #0b293d;
        }

        .latest-label {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 6px;
          color: #06202c;
          background: #35d5e9;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .force-update-label {
          display: inline-block;
          margin: 7px 0;
          padding: 5px 9px;
          border-radius: 6px;
          color: #ffe2a5;
          background: #49351b;
          font-size: 12px;
          font-weight: 800;
        }

        .version-download {
          display: flex;
          width: fit-content;
          margin-top: 14px;
        }

        .version-list {
          display: grid;
          gap: 12px;
        }

        .version-item-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .version-item h3 {
          overflow-wrap: anywhere;
        }

        .release-notes {
          margin-top: 13px;
          padding: 12px;
          border-left: 3px solid #35d5e9;
          border-radius: 6px;
          background: #102d43;
        }

        .release-notes p {
          margin-bottom: 0;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .version-download-link {
          display: inline-block;
          margin-top: 12px;
          color: #35d5e9;
          font-weight: 800;
          text-decoration: none;
        }

        .version-empty,
        .version-more {
          padding: 15px;
          color: #9fb5c9;
          border: 1px dashed #31536e;
          border-radius: 10px;
        }

        @media (max-width: 620px) {
          .updates-action-grid {
            grid-template-columns: 1fr;
          }

          .updates-card,
          .latest-version-card,
          .version-item {
            padding: 15px;
          }

          .updates-card .updates-button,
          .subscription-card .updates-button {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
    }
                      
