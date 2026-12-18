
"use client";

import { useEffect, useState } from "react";

type MediaAsset = {
  id: string;
  name: string;
  fileName: string;
  fileUrl: string;
  hasStorageFile: boolean;
  altText: string | null;
};

type Props = {
  assets: MediaAsset[];
};

export function MediaLibraryPreview({ assets }: Props) {
  const [previewUrls, setPreviewUrls] = useState<
    Record<string, string>
  >({});
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPreviews() {
      const storedAssets = assets.filter(
        (asset) => asset.hasStorageFile
      );

      const externalUrls: Record<string, string> = {};

      for (const asset of assets) {
        if (!asset.hasStorageFile) {
          try {
            const parsed = new URL(asset.fileUrl);

            if (
              ["https:", "http:"].includes(parsed.protocol) &&
              !parsed.username &&
              !parsed.password
            ) {
              externalUrls[asset.id] = parsed.toString();
            }
          } catch {
            // Invalid external image URL is ignored.
          }
        }
      }

      setPreviewUrls(externalUrls);
      setFailedIds([]);
      setLoading(storedAssets.length > 0);

      if (storedAssets.length === 0) {
        setLoading(false);
        return;
      }

      const nextUrls: Record<string, string> = {
        ...externalUrls,
      };

      const nextFailed = new Set<string>();

      try {
        for (
          let start = 0;
          start < storedAssets.length;
          start += 100
        ) {
          if (controller.signal.aborted) return;

          const batch = storedAssets.slice(start, start + 100);

          const response = await fetch("/api/admin/media", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
            },
            signal: controller.signal,
            body: JSON.stringify({
              action: "preview",
              mediaIds: batch.map((asset) => asset.id),
            }),
          });

          const data = await response.json().catch(() => null);

          if (!response.ok || !data?.success) {
            batch.forEach((asset) => {
              nextFailed.add(asset.id);
            });
            continue;
          }

          if (
            data.previewUrls &&
            typeof data.previewUrls === "object"
          ) {
            for (const [id, url] of Object.entries(
              data.previewUrls
            )) {
              if (
                typeof id === "string" &&
                batch.some((asset) => asset.id === id) &&
                typeof url === "string"
              ) {
                try {
                  const parsed = new URL(url);

                  if (
                    parsed.protocol === "https:" &&
                    !parsed.username &&
                    !parsed.password
                  ) {
                    nextUrls[id] = parsed.toString();
                  } else {
                    nextFailed.add(id);
                  }
                } catch {
                  nextFailed.add(id);
                }
              }
            }
          }

          if (Array.isArray(data.failedIds)) {
            for (const id of data.failedIds) {
              if (
                typeof id === "string" &&
                batch.some((asset) => asset.id === id)
              ) {
                nextFailed.add(id);
              }
            }
          }

          for (const asset of batch) {
            if (!nextUrls[asset.id]) {
              nextFailed.add(asset.id);
            }
          }
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        storedAssets.forEach((asset) => {
          if (!nextUrls[asset.id]) {
            nextFailed.add(asset.id);
          }
        });
      }

      if (!controller.signal.aborted) {
        setPreviewUrls(nextUrls);
        setFailedIds([...nextFailed]);
        setLoading(false);
      }
    }

    loadPreviews();

    return () => {
      controller.abort();
    };
  }, [assets, retryKey]);

  function handleImageError(asset: MediaAsset) {
    setFailedIds((current) =>
      current.includes(asset.id)
        ? current
        : [...current, asset.id]
    );
  }

  function retryPreview() {
    setRetryKey((current) => current + 1);
  }

  return (
    <div className="ml-preview-grid">
      {assets.map((asset) => {
        const imageUrl = previewUrls[asset.id];
        const failed = failedIds.includes(asset.id);

        return (
          <article className="ml-preview-card" key={asset.id}>
            <div className="ml-preview-image">
              {imageUrl && !failed ? (
                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${asset.name}`}
                >
                  <img
                    src={imageUrl}
                    alt={asset.altText || asset.name}
                    loading="lazy"
                    onError={() => handleImageError(asset)}
                  />
                </a>
              ) : (
                <div className="ml-preview-placeholder">
                  {loading && !failed ? (
                    <>
                      <span className="ml-preview-spinner" />
                      <small>Loading preview...</small>
                    </>
                  ) : (
                    <>
                      <span className="ml-preview-placeholder-icon">
                        ▧
                      </span>
                      <small>
                        {failed
                          ? "Preview unavailable"
                          : "No image preview"}
                      </small>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="ml-preview-info">
              <strong title={asset.name}>{asset.name}</strong>
              <small title={asset.fileName}>{asset.fileName}</small>

              {imageUrl && !failed ? (
                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-preview-open"
                >
                  Open Image
                </a>
              ) : failed ? (
                <button
                  type="button"
                  className="ml-preview-retry"
                  onClick={retryPreview}
                  disabled={loading}
                >
                  Retry Preview
                </button>
              ) : (
                <span className="ml-preview-status">
                  {loading
                    ? "Preparing preview"
                    : "Preview unavailable"}
                </span>
              )}
            </div>
          </article>
        );
      })}

      <style jsx>{`
        .ml-preview-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fill,
            minmax(min(100%, 190px), 1fr)
          );
          gap: 13px;
          width: 100%;
        }

        .ml-preview-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0b1b2e;
        }

        .ml-preview-image {
          display: grid;
          place-items: center;
          width: 100%;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: linear-gradient(135deg, #102b40, #091629);
        }

        .ml-preview-image a {
          display: block;
          width: 100%;
          height: 100%;
        }

        .ml-preview-image img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .ml-preview-placeholder {
          display: grid;
          justify-items: center;
          align-content: center;
          gap: 9px;
          width: 100%;
          height: 100%;
          color: #8da9c2;
        }

        .ml-preview-placeholder-icon {
          color: #55ddec;
          font-size: 30px;
        }

        .ml-preview-placeholder small {
          font-size: 10px;
        }

        .ml-preview-spinner {
          width: 22px;
          height: 22px;
          border: 2px solid #31566b;
          border-top-color: #71dfdc;
          border-radius: 50%;
          animation: ml-preview-spin 0.8s linear infinite;
        }

        .ml-preview-info {
          display: grid;
          gap: 6px;
          padding: 11px;
        }

        .ml-preview-info strong,
        .ml-preview-info small {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ml-preview-info strong {
          color: #e5f4ff;
          font-size: 11px;
        }

        .ml-preview-info small {
          color: #8da9c2;
          font-size: 9px;
        }

        .ml-preview-open,
        .ml-preview-retry {
          justify-self: start;
          margin-top: 3px;
          color: #71dfdc;
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
        }

        .ml-preview-retry {
          padding: 6px 9px;
          border: 1px solid #286176;
          border-radius: 7px;
          background: #123748;
          cursor: pointer;
        }

        .ml-preview-retry:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .ml-preview-status {
          color: #91a8c2;
          font-size: 9px;
        }

        @keyframes ml-preview-spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
