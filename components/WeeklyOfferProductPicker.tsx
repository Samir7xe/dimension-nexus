"use client";

import { useEffect, useState } from "react";

type PickerProduct = {
  id: string;
  name: string;
  publishStatus: string;
  sellingPrice: string;
  originalPrice: string;
  categoryName: string;
  logo: {
    id: string;
    name: string;
    mediaType: string;
    mimeType: string | null;
    altText: string | null;
  } | null;
};

type Props = {
  products: PickerProduct[];
};

export default function WeeklyOfferProductPicker({
  products,
}: Props) {
  const [previewUrls, setPreviewUrls] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    let cancelled = false;

    async function loadPreviews() {
      const mediaIds = [
        ...new Set(
          products
            .filter(
              (product) =>
                product.logo &&
                (product.logo.mediaType === "IMAGE" ||
                  product.logo.mimeType
                    ?.toLowerCase()
                    .startsWith("image/"))
            )
            .map((product) => product.logo!.id)
        ),
      ];

      if (mediaIds.length === 0) return;

      const collected: Record<string, string> = {};

      for (let index = 0; index < mediaIds.length; index += 100) {
        const batch = mediaIds.slice(index, index + 100);

        try {
          const response = await fetch("/api/admin/media", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "preview",
              mediaIds: batch,
            }),
            cache: "no-store",
          });

          const data = await response.json();

          if (
            response.ok &&
            data.success &&
            data.previewUrls &&
            typeof data.previewUrls === "object"
          ) {
            Object.assign(collected, data.previewUrls);
          }
        } catch (error) {
          console.error(
            "Weekly Offer image preview failed:",
            error
          );
        }
      }

      if (!cancelled) {
        setPreviewUrls(collected);
      }
    }

    void loadPreviews();

    return () => {
      cancelled = true;
    };
  }, [products]);

  return (
    <div className="weekly-product-picker">
      {products.map((product) => {
        const logo = product.logo;
        const imageUrl = logo
          ? previewUrls[logo.id]
          : undefined;

        return (
          <label
            className="weekly-product-item"
            key={product.id}
          >
            <input
              type="radio"
              name="productId"
              value={product.id}
              required
            />

            <span className="weekly-product-image">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={logo?.altText || product.name}
                  loading="lazy"
                />
              ) : (
                <span className="weekly-product-image-placeholder">
                  {logo ? "…" : "F"}
                </span>
              )}
            </span>

            <span className="weekly-product-info">
              <strong>{product.name}</strong>

              <small>
                {product.categoryName || "Uncategorized"}
              </small>

              <small>
                Selling Price: {product.sellingPrice || "Not set"}
                {" · "}
                Original Price: {product.originalPrice || "Not set"}
              </small>

              {product.publishStatus !== "published" && (
                <small className="weekly-product-status">
                  {product.publishStatus}
                </small>
              )}
            </span>
          </label>
        );
      })}

      <style jsx>{`
        .weekly-product-picker {
          height: 350px;
          overflow-y: auto;
          overscroll-behavior: contain;
          border: 1px solid rgba(128, 160, 180, 0.35);
          border-radius: 12px;
          background: var(--surface-strong, #0c1b2b);
          scrollbar-width: thin;
        }

        .weekly-product-item {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 82px;
          padding: 11px;
          border-bottom: 1px solid rgba(128, 160, 180, 0.18);
          cursor: pointer;
          transition: background 160ms ease;
        }

        .weekly-product-item:last-child {
          border-bottom: 0;
        }

        .weekly-product-item:hover {
          background: rgba(34, 211, 238, 0.07);
        }

        .weekly-product-item > input {
          width: 17px;
          min-width: 17px;
          height: 17px;
          margin: 0;
          accent-color: #e5ad43;
          cursor: pointer;
        }

        .weekly-product-image {
          width: 58px;
          height: 58px;
          min-width: 58px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(128, 160, 180, 0.25);
          border-radius: 9px;
          background: rgba(128, 160, 180, 0.08);
        }

        .weekly-product-image img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }

        .weekly-product-image-placeholder {
          color: #80a8bd;
          font-size: 19px;
          font-weight: 800;
        }

        .weekly-product-info {
          min-width: 0;
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 4px;
        }

        .weekly-product-info strong {
          color: var(--text, #edf5ff);
          font-size: 12px;
          font-weight: 800;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        .weekly-product-info small {
          color: var(--muted, #9db2c9);
          font-size: 10px;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        .weekly-product-info .weekly-product-status {
          color: #e5ad43;
          text-transform: capitalize;
        }

        .weekly-product-item:has(input:checked) {
          background: rgba(229, 173, 67, 0.11);
        }

        .weekly-product-item:has(input:focus-visible) {
          outline: 2px solid #55ded7;
          outline-offset: -2px;
        }
      `}</style>
    </div>
  );
}
