
"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "../../admin-shell";

type MediaImage = {
  id: string;
  name: string;
  fileName: string;
  fileUrl: string;
  altText: string | null;
  mimeType: string | null;
  mediaType?: string;
  createdAt?: string;
};

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  currency: string;
  logo?: MediaImage | null;
};

type AdminProductsResponse = {
  success: boolean;
  message?: string;
  products?: {
    id: string;
    logo: MediaImage | null;
  }[];
};

type GetupProduct = {
  productId: string;
  product: FashionProduct;
};

type FashionGetup = {
  id: string;
  imageMediaId: string;
  displayOrder: number;
  isActive: boolean;
  image: MediaImage;
  products: GetupProduct[];
};

type ApiResponse = {
  success: boolean;
  message?: string;
  getups?: FashionGetup[];
  fashionProducts?: FashionProduct[];
  mediaImages?: MediaImage[];
  previewUrls?: Record<string, string>;
};

const MAX_PRODUCTS = 10;

function formatPrice(
  value: string | number | null,
  currency = "INR"
) {
  if (value === null || value === undefined || value === "") {
    return "Price unavailable";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Price unavailable";
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export default function FashionGetupsPage() {
  const [getups, setGetups] = useState<FashionGetup[]>([]);
  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [images, setImages] = useState<MediaImage[]>([]);
  const [previewUrls, setPreviewUrls] = useState<
    Record<string, string>
  >({});

  const [selectedImageId, setSelectedImageId] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<
    string[]
  >([]);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [response, productsResponse] = await Promise.all([
        fetch("/api/admin/fashion/getups", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/admin/products", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }),
      ]);

      const data = (await response.json()) as ApiResponse;
      const adminData =
        (await productsResponse.json()) as AdminProductsResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Fashion Getups লোড করা যায়নি।"
        );
      }

      if (!productsResponse.ok || !adminData.success) {
        throw new Error(
          adminData.message || "Product Images লোড করা যায়নি।"
        );
      }

      const nextGetups = data.getups ?? [];
      const nextImages = data.mediaImages ?? [];

      const adminProductMap = new Map(
        (adminData.products ?? []).map((product) => [
          product.id,
          product,
        ])
      );

      const nextProducts = (data.fashionProducts ?? []).map(
        (product) => ({
          ...product,
          logo: adminProductMap.get(product.id)?.logo ?? null,
        })
      );

      setGetups(nextGetups);
      setProducts(nextProducts);
      setImages(nextImages);

      const mediaIds = [
        ...new Set([
          ...nextImages.map((image) => image.id),
          ...nextGetups.map((getup) => getup.imageMediaId),
          ...nextProducts.flatMap((product) =>
            product.logo ? [product.logo.id] : []
          ),
        ]),
      ];

      const collectedPreviewUrls: Record<string, string> = {};

      for (
        let index = 0;
        index < mediaIds.length;
        index += 100
      ) {
        const batch = mediaIds.slice(index, index + 100);

        const previewResponse = await fetch(
          "/api/admin/media",
          {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "preview",
              mediaIds: batch,
            }),
          }
        );

        const previewData =
          (await previewResponse.json()) as ApiResponse;

        if (previewResponse.ok && previewData.success) {
          Object.assign(
            collectedPreviewUrls,
            previewData.previewUrls ?? {}
          );
        }
      }

      setPreviewUrls(collectedPreviewUrls);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ডেটা লোড করা যায়নি।"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function resetForm() {
    setSelectedImageId("");
    setSelectedProductIds([]);
    setEditingId(null);
  }

  function toggleProduct(productId: string) {
    setSelectedProductIds((current) => {
      if (current.includes(productId)) {
        setError("");
        return current.filter((id) => id !== productId);
      }

      if (current.length >= MAX_PRODUCTS) {
        setError("একটি Getup-এ সর্বোচ্চ ১০টি Product রাখা যাবে।");
        return current;
      }

      setError("");
      return [...current, productId];
    });
  }

  function startEditing(getup: FashionGetup) {
    setEditingId(getup.id);
    setSelectedImageId(getup.imageMediaId);
    setSelectedProductIds(
      getup.products.map((item) => item.productId)
    );

    setError("");
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function saveGetup() {
    setError("");
    setNotice("");

    if (!selectedImageId) {
      setError("Media Library থেকে একটি Getup Image নির্বাচন করুন।");
      return;
    }

    if (
      selectedProductIds.length < 1 ||
      selectedProductIds.length > MAX_PRODUCTS
    ) {
      setError("১ থেকে ১০টি Published Fashion Product নির্বাচন করুন।");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        "/api/admin/fashion/getups",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            editingId
              ? {
                  action: "update",
                  id: editingId,
                  imageMediaId: selectedImageId,
                  productIds: selectedProductIds,
                }
              : {
                  imageMediaId: selectedImageId,
                  productIds: selectedProductIds,
                  isActive: true,
                }
          ),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Fashion Getup সংরক্ষণ করা যায়নি।"
        );
      }

      setNotice(
        editingId
          ? "Fashion Getup সফলভাবে আপডেট হয়েছে।"
          : "নতুন Fashion Getup তৈরি হয়েছে।"
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "সংরক্ষণ করা যায়নি।"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(getup: FashionGetup) {
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/admin/fashion/getups",
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "toggle-active",
            id: getup.id,
            isActive: !getup.isActive,
          }),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Status পরিবর্তন করা যায়নি।"
        );
      }

      setNotice(
        getup.isActive
          ? "Getup নিষ্ক্রিয় করা হয়েছে।"
          : "Getup সক্রিয় করা হয়েছে।"
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Status পরিবর্তন করা যায়নি।"
      );
    }
  }

  async function deleteGetup(getup: FashionGetup) {
    const confirmed = window.confirm(
      "এই Fashion Getup মুছে ফেলতে চান? মূল Fashion Products এবং Media Library-এর Image মুছবে না।"
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/admin/fashion/getups",
        {
          method: "DELETE",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: getup.id,
          }),
        }
      );

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Getup মুছে ফেলা যায়নি।"
        );
      }

      if (editingId === getup.id) {
        resetForm();
      }

      setNotice("Fashion Getup মুছে ফেলা হয়েছে।");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Getup মুছে ফেলা যায়নি।"
      );
    }
  }

  return (
    <AdminShell
      activeGroup="home"
      title="Fashion Full Getup"
      description="Create and manage complete Fashion Getups using your existing Media Library and Published Fashion Products."
    >
      <main className="getup-admin">
        <div className="top-navigation">
          <a
            href="/creator-room-7f3c/dashboard"
            className="back-link"
          >
            ← Back to Control Center
          </a>

          <span className="workspace-status">
            <i />
            ADMIN WORKSPACE
          </span>
        </div>

        <section className="intro-panel">
          <div>
            <span className="eyebrow">
              FASHION MANAGEMENT
            </span>

            <h2>Fashion Full Getup</h2>

            <p>
              একটি Getup Image নির্বাচন করুন এবং তার সঙ্গে
              সর্বোচ্চ ১০টি Published Fashion Product যুক্ত করুন।
            </p>
          </div>

          <div className="intro-icon" aria-hidden="true">
            ✧
          </div>
        </section>

        {error && (
          <div className="message error-message" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="message success-message" role="status">
            {notice}
          </div>
        )}

        <section className="editor-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                {editingId ? "EDIT GETUP" : "CREATE NEW"}
              </span>

              <h3>
                {editingId
                  ? "Update Fashion Getup"
                  : "Create a Fashion Getup"}
              </h3>
            </div>

            {editingId && (
              <button
                type="button"
                className="cancel-button"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="field-section">
            <div className="field-heading">
              <div>
                <h4>01. Select Getup Cover Image</h4>
                <p>
                  শুধু Media Library থেকে একটি Cover Image নির্বাচন করুন।
                </p>
              </div>

              <span className="selection-count">
                {selectedImageId ? "1 selected" : "0 selected"}
              </span>
            </div>

            {images.length === 0 ? (
              <div className="empty-state">
                কোনো Image পাওয়া যায়নি। আগে Media Library-তে
                Image Upload করুন।
              </div>
            ) : (
              <div className="image-grid">
                {images.map((image) => {
                  const selected =
                    selectedImageId === image.id;

                  const preview = previewUrls[image.id];

                  return (
                    <button
                      type="button"
                      key={image.id}
                      className={`image-option ${
                        selected ? "selected" : ""
                      }`}
                      onClick={() =>
                        setSelectedImageId(image.id)
                      }
                      aria-pressed={selected}
                    >
                      <div className="image-preview">
                        {preview ? (
                          <img
                            src={preview}
                            alt={image.altText || image.name}
                          />
                        ) : (
                          <span>Preview unavailable</span>
                        )}

                        {selected && (
                          <span className="selected-check">
                            ✓
                          </span>
                        )}
                      </div>

                      <span className="image-name">
                        {image.name || image.fileName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="field-section">
            <div className="field-heading">
              <div>
                <h4>02. Select Fashion Products</h4>
                <p>
                  শুধু Published Fashion Products দেখানো হচ্ছে।
                  পুরো Product Row-তে ক্লিক করে Select করুন।
                </p>
              </div>

              <span className="selection-count">
                {selectedProductIds.length}/{MAX_PRODUCTS}
              </span>
            </div>

            <div className="selection-progress">
              <span
                style={{
                  width: `${
                    (selectedProductIds.length / MAX_PRODUCTS) * 100
                  }%`,
                }}
              />
            </div>

            {products.length === 0 ? (
              <div className="empty-state">
                কোনো Published Fashion Product পাওয়া যায়নি।
              </div>
            ) : (
              <div className="product-selection-list">
                {products.map((product) => {
                  const selected =
                    selectedProductIds.includes(product.id);

                  const limitReached =
                    selectedProductIds.length >= MAX_PRODUCTS &&
                    !selected;

                  const productImage =
                    product.logo &&
                    (
                      product.logo.mediaType === "IMAGE" ||
                      Boolean(
                        product.logo.mimeType
                          ?.toLowerCase()
                          .startsWith("image/")
                      )
                    )
                      ? product.logo
                      : null;

                  return (
                    <button
                      type="button"
                      key={product.id}
                      className={`product-option ${
                        selected ? "product-selected" : ""
                      } ${
                        limitReached ? "product-disabled" : ""
                      }`}
                      onClick={() => {
                        if (!limitReached) {
                          toggleProduct(product.id);
                        }
                      }}
                      disabled={limitReached}
                      aria-pressed={selected}
                      aria-label={`${
                        selected ? "Deselect" : "Select"
                      } ${product.name}`}
                    >
                      <span className="product-thumb">
                        {productImage &&
                        previewUrls[productImage.id] ? (
                          <img
                            src={previewUrls[productImage.id]}
                            alt={productImage.altText || product.name}
                          />
                        ) : (
                          <span>F</span>
                        )}
                      </span>

                      <span className="product-copy">
                        <strong>{product.name}</strong>
                        <small>{product.slug}</small>
                      </span>

                      <span className="product-price">
                        {formatPrice(
                          product.sellingPrice,
                          product.currency
                        )}
                      </span>

                      <span
                        className={`selection-mark ${
                          selected ? "marked" : ""
                        }`}
                        aria-hidden="true"
                      >
                        {selected ? "✓" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="save-button"
            onClick={saveGetup}
            disabled={
              saving ||
              loading ||
              !selectedImageId ||
              selectedProductIds.length === 0
            }
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Fashion Getup"
                : "Create Fashion Getup"}
          </button>
        </section>

        <section className="existing-section">
          <div className="section-heading existing-heading">
            <div>
              <span className="eyebrow">
                GETUP DIRECTORY
              </span>

              <h3>Existing Fashion Getups</h3>
            </div>

            <span className="total-count">
              {getups.length} Total
            </span>
          </div>

          {loading ? (
            <div className="empty-state">
              Fashion Getups লোড হচ্ছে...
            </div>
          ) : getups.length === 0 ? (
            <div className="empty-state">
              এখনো কোনো Fashion Getup তৈরি করা হয়নি।
            </div>
          ) : (
            <div className="getup-list">
              {getups.map((getup) => (
                <article
                  className="getup-card"
                  key={getup.id}
                >
                  <div className="getup-card-main">
                    <div className="getup-thumbnail">
                      {previewUrls[getup.imageMediaId] ? (
                        <img
                          src={previewUrls[getup.imageMediaId]}
                          alt="Fashion Getup"
                        />
                      ) : (
                        <span>No Preview</span>
                      )}
                    </div>

                    <div className="getup-information">
                      <div className="getup-title-row">
                        <strong>
                          Fashion Getup
                        </strong>

                        <span
                          className={`status-pill ${
                            getup.isActive
                              ? "active"
                              : "inactive"
                          }`}
                        >
                          {getup.isActive
                            ? "ACTIVE"
                            : "INACTIVE"}
                        </span>
                      </div>

                      <span className="getup-meta">
                        {getup.products.length} Products
                      </span>

                      <div className="assigned-products">
                        {getup.products.map((item) => (
                          <span key={item.productId}>
                            {item.product.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="getup-actions">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => startEditing(getup)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="toggle-button"
                      onClick={() => toggleActive(getup)}
                    >
                      {getup.isActive
                        ? "Deactivate"
                        : "Activate"}
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => deleteGetup(getup)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <style jsx>{`
        .getup-admin {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          padding-bottom: 30px;
          color: #edf5ff;
        }

        .top-navigation {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }

        .back-link {
          color: #9edee8;
          text-decoration: none;
          font-size: 11px;
          font-weight: 750;
        }

        .back-link:hover {
          color: #58e5e2;
        }

        .workspace-status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #8eabc0;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .workspace-status i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4bd6a8;
          box-shadow: 0 0 9px #4bd6a880;
        }

        .intro-panel {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 23px;
          border: 1px solid #24516a;
          border-radius: 17px;
          background:
            radial-gradient(
              circle at 90% 12%,
              rgba(216, 184, 92, 0.12),
              transparent 34%
            ),
            linear-gradient(125deg, #102b45, #09192c);
        }

        .eyebrow {
          display: block;
          color: #68dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
          line-height: 1.6;
        }

        .intro-panel h2 {
          margin: 8px 0;
          color: #f1f7ff;
          font-size: clamp(22px, 4vw, 29px);
          font-weight: 850;
          letter-spacing: -0.6px;
        }

        .intro-panel p {
          max-width: 650px;
          margin: 0;
          color: #a2b8cb;
          font-size: 11px;
          line-height: 1.8;
        }

        .intro-icon {
          width: 58px;
          height: 58px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #34728a;
          border-radius: 17px;
          background: #12364a;
          color: #77e6e0;
          font-size: 31px;
        }

        .message {
          margin-top: 15px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 11px;
          line-height: 1.6;
        }

        .error-message {
          border: 1px solid #854452;
          background: #351d2a;
          color: #ffb6c1;
        }

        .success-message {
          border: 1px solid #286b5a;
          background: #102f2c;
          color: #9be8ce;
        }

        .editor-panel,
        .existing-section {
          margin-top: 20px;
          padding: 20px;
          border: 1px solid #263e57;
          border-radius: 16px;
          background: #0b1729;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 19px;
          padding-bottom: 15px;
          border-bottom: 1px solid #263b55;
        }

        .section-heading h3 {
          margin: 5px 0 0;
          color: #edf5ff;
          font-size: 18px;
          font-weight: 850;
        }

        .cancel-button {
          min-height: 34px;
          padding: 0 11px;
          border: 1px solid #53677e;
          border-radius: 8px;
          background: #18283a;
          color: #c4d4e4;
          font-size: 10px;
          font-weight: 750;
          cursor: pointer;
        }

        .field-section {
          margin-top: 23px;
        }

        .field-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 13px;
        }

        .field-heading h4 {
          margin: 0;
          color: #e8f2fc;
          font-size: 13px;
          font-weight: 850;
        }

        .field-heading p {
          margin: 5px 0 0;
          color: #8fa8bd;
          font-size: 10px;
          line-height: 1.6;
        }

        .selection-count,
        .total-count {
          flex-shrink: 0;
          padding: 6px 9px;
          border: 1px solid #28566a;
          border-radius: 8px;
          background: #102b3a;
          color: #9be9f2;
          font-size: 9px;
          font-weight: 850;
        }

        .image-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fill,
            minmax(105px, 1fr)
          );
          gap: 11px;
        }

        .image-option {
          min-width: 0;
          padding: 6px;
          border: 1px solid #2b4057;
          border-radius: 11px;
          background: #101f32;
          color: #dbe8f5;
          text-align: left;
          cursor: pointer;
        }

        .image-option.selected {
          border-color: #40d7d4;
          background: #123340;
          box-shadow: 0 0 0 1px #40d7d433;
        }

        .image-preview {
          position: relative;
          aspect-ratio: 1 / 1;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 7px;
          background: #071321;
          color: #8199af;
          font-size: 9px;
          text-align: center;
        }

        .image-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .selected-check {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 22px;
          height: 22px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #25bcae;
          color: #062a2b;
          font-size: 13px;
          font-weight: 900;
        }

        .image-name {
          display: block;
          overflow: hidden;
          margin-top: 7px;
          color: #b9cbdc;
          font-size: 9px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .selection-progress {
          height: 5px;
          margin: 0 0 13px;
          overflow: hidden;
          border-radius: 20px;
          background: #1a2d42;
        }

        .selection-progress span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #13b8c7, #54e1c2);
          transition: width 150ms ease;
        }

        .product-selection-list {
          display: grid;
          gap: 8px;
          max-height: 350px;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding-right: 5px;
        }

        .product-option {
          position: relative;
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px;
          border: 1px solid #263d55;
          border-radius: 10px;
          background: #101f32;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition:
            border-color 150ms ease,
            background 150ms ease;
        }

        .product-option:hover:not(:disabled) {
          border-color: #43849a;
          background: #142a3d;
        }

        .product-option.product-selected {
          border-color: #36c9c5;
          background: #102d39;
          box-shadow: 0 0 0 1px #36c9c533;
        }

        .product-thumb {
          position: relative;
          width: 54px;
          height: 66px;
          flex: 0 0 54px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 7px;
          background: #071321;
          color: #8fa8bd;
          font-size: 17px;
          font-weight: 850;
        }

        .product-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .product-option.product-disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .product-option:disabled {
          cursor: not-allowed;
        }

        .product-copy {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .product-copy strong {
          overflow: hidden;
          color: #e3edf8;
          font-size: 11px;
          font-weight: 750;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .product-copy small {
          overflow: hidden;
          color: #8299af;
          font-size: 9px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .product-price {
          flex-shrink: 0;
          color: #9ce7d0;
          font-size: 10px;
          font-weight: 800;
          text-align: right;
        }

        .selection-mark {
          width: 21px;
          height: 21px;
          flex: 0 0 21px;
          display: grid;
          place-items: center;
          border: 1px solid #52677c;
          border-radius: 50%;
          color: transparent;
          font-size: 12px;
          font-weight: 900;
        }

        .selection-mark.marked {
          border-color: #43d9d1;
          background: #43d9d1;
          color: #052b2c;
        }

        .save-button {
          width: 100%;
          min-height: 46px;
          margin-top: 22px;
          border: 1px solid #28c7c6;
          border-radius: 10px;
          background: linear-gradient(110deg, #087e91, #087e78);
          color: #f1ffff;
          font-size: 12px;
          font-weight: 850;
          cursor: pointer;
        }

        .save-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .existing-heading {
          margin-bottom: 15px;
        }

        .getup-list {
          display: grid;
          gap: 12px;
        }

        .getup-card {
          min-width: 0;
          padding: 12px;
          border: 1px solid #293f56;
          border-radius: 12px;
          background: #101f32;
        }

        .getup-card-main {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .getup-thumbnail {
          width: 88px;
          height: 105px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 8px;
          background: #071321;
          color: #8199af;
          font-size: 9px;
        }

        .getup-thumbnail img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .getup-information {
          min-width: 0;
          flex: 1;
        }

        .getup-title-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .getup-title-row strong {
          color: #edf5ff;
          font-size: 12px;
        }

        .status-pill {
          padding: 4px 7px;
          border-radius: 6px;
          font-size: 8px;
          font-weight: 850;
        }

        .status-pill.active {
          background: #123d36;
          color: #8de5c5;
        }

        .status-pill.inactive {
          background: #3b2e28;
          color: #e9bc8f;
        }

        .getup-meta {
          display: block;
          margin-top: 7px;
          color: #8da8be;
          font-size: 9px;
        }

        .assigned-products {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin-top: 9px;
        }

        .assigned-products span {
          max-width: 100%;
          overflow: hidden;
          padding: 5px 7px;
          border: 1px solid #30485f;
          border-radius: 6px;
          background: #14283d;
          color: #b8ccdc;
          font-size: 8px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .getup-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 12px;
          padding-top: 11px;
          border-top: 1px solid #293e53;
        }

        .getup-actions button {
          min-height: 32px;
          padding: 0 10px;
          border-radius: 7px;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-button {
          border: 1px solid #28758a;
          background: #10374a;
          color: #9ce7f1;
        }

        .toggle-button {
          border: 1px solid #596078;
          background: #252a40;
          color: #d0d3e9;
        }

        .delete-button {
          border: 1px solid #804253;
          background: #351f2c;
          color: #ffb0bd;
        }

        .empty-state {
          padding: 22px 15px;
          border: 1px dashed #344d65;
          border-radius: 10px;
          color: #91a9bd;
          font-size: 11px;
          line-height: 1.7;
          text-align: center;
        }

        @media (max-width: 520px) {
          .intro-panel {
            padding: 17px;
            border-radius: 14px;
          }

          .intro-icon {
            width: 45px;
            height: 45px;
            border-radius: 13px;
            font-size: 25px;
          }

          .editor-panel,
          .existing-section {
            padding: 13px;
            border-radius: 13px;
          }

          .image-grid {
            grid-template-columns: repeat(
              auto-fill,
              minmax(88px, 1fr)
            );
            gap: 8px;
          }

          .product-option {
            gap: 8px;
            padding: 9px;
          }

          .product-copy strong {
            font-size: 10px;
          }

          .product-price {
            font-size: 9px;
          }

          .getup-thumbnail {
            width: 75px;
            height: 92px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .selection-progress span,
          .product-option {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
