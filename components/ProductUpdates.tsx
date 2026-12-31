
"use client";

import { useCallback, useEffect, useState } from "react";

type ApiResponse = {
  success?: boolean;
  message?: string;
  isSubscribed?: boolean;
  subscription?: {
    email?: string | null;
    isActive?: boolean;
    createdAt?: string;
  } | null;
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

type ProductUpdatesProps = {
  slug: string;
  productType: string;
};

const VISITOR_KEY = "dimension_nexus_visitor";

function getVisitorId(): string | null {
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

function formatDate(value: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatFileSize(value: string | null): string {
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
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState("");

  const [versions, setVersions] =
    useState<ApiResponse["versions"]>([]);
  const [latestVersion, setLatestVersion] =
    useState<ApiResponse["latestVersion"]>(null);

  const [totalVersions, setTotalVersions] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isApk = productType === "ANDROID_APK";

  const loadSubscription = useCallback(
    async (id: string, signal: AbortSignal) => {
      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(slug)}/updates?visitorId=${encodeURIComponent(id)}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const data = (await response.json()) as ApiResponse;

        if (signal.aborted) return;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load product update preferences."
          );
        }

        setSubscribed(Boolean(data.isSubscribed));
        setEmail(data.subscription?.email ?? "");
      } catch (err) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Could not load product update preferences."
        );
      }
    },
    [slug]
  );

  const loadVersions = useCallback(
    async (signal: AbortSignal) => {
      if (!isApk) return;

      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(slug)}/versions?limit=20`,
          {
            cache: "no-store",
            signal,
          }
        );

        const data = (await response.json()) as ApiResponse;

        if (signal.aborted) return;

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load version history."
          );
        }

        setVersions(data.versions ?? []);
        setLatestVersion(data.latestVersion ?? null);
        setTotalVersions(data.totalVersions ?? 0);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if (
          signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Could not load APK version history."
        );
      }
    },
    [slug, isApk]
  );

  useEffect(() => {
    const controller = new AbortController();

    async function initialize() {
      setLoading(true);
      setError("");

      const id = getVisitorId();

      if (controller.signal.aborted) return;

      setVisitorId(id);

      if (!id) {
        setError(
          "Browser storage is unavailable. Some features may not work."
        );
        setLoading(false);
        return;
      }

      try {
        await Promise.all([
          loadSubscription(id, controller.signal),
          loadVersions(controller.signal),
        ]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      controller.abort();
    };
  }, [loadSubscription, loadVersions]);

  async function toggleSubscription(
    event: React.FormEvent<HTMLFormElement>
  ) {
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
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            subscribed
              ? { visitorId }
              : {
                  visitorId,
                  email: email.trim() || null,
                }
          ),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Subscription update failed."
        );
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
    <section
      className="product-updates-section"
      aria-busy={loading || busy}
    >
      <div className="updates-heading">
        <span className="updates-eyebrow">
          YOUR PRODUCT SPACE
        </span>

        <h2>Stay Connected</h2>

        <p>
          Follow this product and keep track of its updates.
        </p>
      </div>

      <div className="updates-action-grid">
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
              <label
                className="updates-email-label"
                htmlFor="product-updates-email"
              >
                Email address (optional)

                <input
                  id="product-updates-email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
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
              {loading
                ? "Loading..."
                : busy
                  ? "Please wait..."
                  : subscribed
                    ? "Unfollow Updates"
                    : "Follow Updates"}
            </button>
          </form>

          <small>
            This saves your subscription preference. Automatic email
            or push notifications require a separate notification service.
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
        <section
          className="version-history"
          aria-label="APK version history"
        >
          <div className="version-heading">
            <div>
              <span className="updates-eyebrow">
                ANDROID APPLICATION
              </span>

              <h2>Version History</h2>
            </div>

            <span className="version-count">
              {totalVersions} versions
            </span>
          </div>

          {latestVersion && (
            <div className="latest-version-card">
              <span className="latest-label">
                LATEST VERSION
              </span>

              <h3>
                Version {latestVersion.versionName}
              </h3>

              <p>
                Version Code: {latestVersion.versionCode}
              </p>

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

              <p className="latest-version-name">
                Version Name: {latestVersion.versionName}
              </p>
            </div>
          )}

          {versions && versions.length > 0 ? (
            <div className="version-list">
              {versions.map((version) => (
                <article
                  className="version-item"
                  key={version.id}
                >
                  <div className="version-item-top">
                    <h3>
                      Version {version.versionName}
                    </h3>

                    {version.isLatest && (
                      <span className="latest-label">
                        LATEST
                      </span>
                    )}
                  </div>

                  <p>
                    Version Code: {version.versionCode}
                  </p>

                  <p>
                    Released: {formatDate(version.publishedAt)}
                  </p>

                  <p>
                    File Size: {formatFileSize(version.fileSize)}
                  </p>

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
              {loading
                ? "Loading version history..."
                : "No published version history is available yet."}
            </p>
          )}

          {hasMore && (
            <p className="version-more">
              More versions are available, but this view currently
              shows the latest 20 entries.
            </p>
          )}
        </section>
      )}

      <style jsx>{`
        .product-updates-section {
          width: 100%;
          margin-top: 38px;
          color: var(--text);
        }

        .updates-heading {
          margin-bottom: 20px;
        }

        .updates-eyebrow {
          color: var(--cyan);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .updates-heading h2,
        .version-heading h2 {
          margin: 8px 0;
          color: var(--text);
          font-size: clamp(22px, 4vw, 29px);
        }

        .updates-heading p,
        .updates-card p,
        .version-item p,
        .latest-version-card p {
          color: var(--muted);
          line-height: 1.6;
        }

        .updates-action-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 15px;
        }

        .updates-card,
        .latest-version-card,
        .version-item {
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--line);
          border-radius: 14px;
          background: var(--panel);
        }

        .updates-card-icon {
          color: var(--cyan);
          font-size: 29px;
        }

        .updates-card h3,
        .version-item h3,
        .latest-version-card h3 {
          margin: 8px 0;
          color: var(--text);
        }

        .updates-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          min-height: 44px;
          padding: 10px 16px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          color: var(--bg);
          background: var(--cyan);
          font: inherit;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
          touch-action: manipulation;
          transition:
            opacity 0.2s ease,
            transform 0.2s ease,
            background 0.2s ease;
        }

        .updates-button:hover:not(:disabled) {
          opacity: 0.9;
          transform: translateY(-1px);
        }

        .updates-button:active:not(:disabled) {
          transform: scale(0.98);
        }

        .updates-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .updates-button:focus-visible,
        .version-download-link:focus-visible,
        .updates-email-label input:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .updates-email-label {
          display: grid;
          gap: 7px;
          margin: 12px 0;
          color: var(--text);
          font-size: 13px;
          font-weight: 700;
        }

        .updates-email-label input {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          min-height: 44px;
          padding: 11px;
          border: 1px solid var(--line);
          border-radius: 8px;
          color: var(--text);
          background: var(--bg-soft);
          font: inherit;
        }

        .updates-email-label input::placeholder {
          color: var(--muted);
          opacity: 0.8;
        }

        .subscription-card form {
          display: grid;
          gap: 10px;
        }

        .subscription-card small {
          display: block;
          margin-top: 12px;
          color: var(--muted);
          line-height: 1.5;
        }

        .updates-message,
        .updates-error {
          margin-top: 15px;
          padding: 12px;
          border: 1px solid var(--line);
          border-radius: 8px;
          line-height: 1.55;
        }

        .updates-message {
          color: var(--green);
          border-color: color-mix(in srgb, var(--green) 35%, transparent);
          background: color-mix(in srgb, var(--green) 9%, var(--panel));
        }

        .updates-error {
          color: #d94848;
          border-color: color-mix(in srgb, #d94848 35%, transparent);
          background: color-mix(in srgb, #d94848 8%, var(--panel));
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
          color: var(--muted);
          font-size: 13px;
        }

        .latest-version-card {
          margin-bottom: 16px;
          border-color: color-mix(in srgb, var(--cyan) 45%, var(--line));
          background: var(--bg-soft);
        }

        .latest-label {
          display: inline-block;
          padding: 5px 9px;
          border: 1px solid color-mix(in srgb, var(--cyan) 40%, transparent);
          border-radius: 6px;
          color: var(--cyan);
          background: color-mix(in srgb, var(--cyan) 10%, var(--panel));
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .force-update-label {
          display: inline-block;
          margin: 7px 0;
          padding: 5px 9px;
          border: 1px solid color-mix(in srgb, #d9a72e 40%, transparent);
          border-radius: 6px;
          color: #b88718;
          background: color-mix(in srgb, #d9a72e 10%, var(--panel));
          font-size: 12px;
          font-weight: 800;
        }

        .version-download {
          display: flex;
          width: fit-content;
          max-width: 100%;
          margin-top: 14px;
          text-align: center;
        }

        .latest-version-name {
          margin: 8px 0 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.45;
          text-align: center;
          overflow-wrap: anywhere;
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
          border-left: 3px solid var(--cyan);
          border-radius: 6px;
          background: var(--bg-soft);
        }

        .release-notes strong {
          color: var(--text);
        }

        .release-notes p {
          margin-bottom: 0;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .version-download-link {
          display: inline-block;
          min-height: 40px;
          margin-top: 12px;
          padding: 9px 0;
          color: var(--cyan);
          font-weight: 800;
          text-decoration: none;
        }

        .version-download-link:hover {
          text-decoration: underline;
          text-underline-offset: 4px;
        }

        .version-empty,
        .version-more {
          padding: 15px;
          color: var(--muted);
          border: 1px dashed var(--line);
          border-radius: 10px;
          line-height: 1.6;
        }

        @media (max-width: 620px) {
          .updates-card,
          .latest-version-card,
          .version-item {
            padding: 15px;
          }

          .subscription-card .updates-button {
            width: 100%;
          }

          .version-download {
            width: 100%;
          }

          .version-heading {
            align-items: flex-start;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .updates-button {
            transition: none;
          }

          .updates-button:hover:not(:disabled),
          .updates-button:active:not(:disabled) {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}
