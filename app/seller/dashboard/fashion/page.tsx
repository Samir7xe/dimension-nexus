"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Option = {
  id: string;
  name: string;
  slug: string;
};

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  fashionAvailability: string | null;
  status: string;
  publishStatus: string;
  isVisible: boolean;
  createdAt: string;

  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  currency: string;
  discountPercent: number | null;

  logo: {
    fileName: string;
  } | null;

  subcategory: {
    name: string;
  } | null;

  fashionCollectionItems: {
    collection: {
      name: string;
    };
  }[];

  fashionColorImages: {
    id: string;
    colorName: string;
    media: {
      fileName: string;
    };
  }[];
};

type UploadedMedia = {
  id: string;
  fileName: string;
};

const MAX_SIZE = 6 * 1024 * 1024;
const MAX_GALLERY = 30;
const MAX_PRICE = 9999999999.99;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

async function readResponse(response: Response) {
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || "Request could not be completed."
    );
  }

  return result;
}

function validatePrice(value: string): boolean {
  if (!value.trim()) {
    return true;
  }

  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value.trim())) {
    return false;
  }

  const number = Number(value);

  return (
    Number.isFinite(number) &&
    number >= 0 &&
    number <= MAX_PRICE
  );
}

function formatPrice(
  value: string | number | null,
  currency: string
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return null;
  }

  const safeCurrency = /^[A-Z]{3}$/.test(currency)
    ? currency
    : "INR";

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: safeCurrency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${safeCurrency} ${amount.toFixed(2)}`;
  }
}

export default function FashionSellerProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [collections, setCollections] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);

  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [uploadProgress, setUploadProgress] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [affiliateUrl, setAffiliateUrl] = useState("");

  const [sellingPrice, setSellingPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [currency, setCurrency] = useState("INR");

  const [collectionId, setCollectionId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  const [availability, setAvailability] = useState("AVAILABLE");
  const [season, setSeason] = useState("ALL_SEASON");

  const [mainImage, setMainImage] = useState<File | null>(null);
  const [galleryImages, setGalleryImages] = useState<File[]>([]);

  const loadProducts = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(
        "/api/seller/fashion-products",
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      const result = await readResponse(response);

      setProducts(
        Array.isArray(result.products)
          ? result.products
          : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load products."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);

    try {
      const response = await fetch(
        "/api/seller/fashion-options",
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      const result = await readResponse(response);

      setCollections(
        Array.isArray(result.collections)
          ? result.collections
          : []
      );

      setCategories(
        Array.isArray(result.categories)
          ? result.categories
          : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load Fashion categories."
      );
    } finally {
      setOptionsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProducts();
    void loadOptions();
  }, [loadProducts, loadOptions]);

  function resetForm() {
    setName("");
    setSlug("");
    setSlugEdited(false);

    setAffiliateUrl("");

    setSellingPrice("");
    setOriginalPrice("");
    setCurrency("INR");

    setCollectionId("");
    setSubcategoryId("");

    setAvailability("AVAILABLE");
    setSeason("ALL_SEASON");

    setMainImage(null);
    setGalleryImages([]);

    const mainInput = document.getElementById(
      "main-fashion-image"
    ) as HTMLInputElement | null;

    const galleryInput = document.getElementById(
      "gallery-fashion-images"
    ) as HTMLInputElement | null;

    if (mainInput) {
      mainInput.value = "";
    }

    if (galleryInput) {
      galleryInput.value = "";
    }
  }

  function validateImage(file: File) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error(
        `${file.name}: Only JPEG, PNG, WebP, GIF and AVIF images are allowed.`
      );
    }

    if (file.size <= 0 || file.size > MAX_SIZE) {
      throw new Error(
        `${file.name}: Image size must not exceed 6 MB.`
      );
    }
  }

  async function uploadImage(
    file: File
  ): Promise<UploadedMedia> {
    validateImage(file);

    const signResponse = await fetch(
      "/api/seller/fashion-media",
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "sign",
          fileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
        }),
      }
    );

    const signed = await readResponse(signResponse);

    const uploadUrl = new URL(signed.signedUrl);
    uploadUrl.searchParams.set("token", signed.token);

    const uploadResponse = await fetch(
      uploadUrl.toString(),
      {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      }
    );

    if (!uploadResponse.ok) {
      throw new Error(
        `Could not upload ${file.name} to Storage.`
      );
    }

    const completeResponse = await fetch(
      "/api/seller/fashion-media",
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "complete",
          storageKey: signed.storageKey,
          fileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
          altText: file.name,
        }),
      }
    );

    const completed = await readResponse(
      completeResponse
    );

    if (!completed.media?.id) {
      throw new Error(
        `Could not register ${file.name}.`
      );
    }

    return {
      id: completed.media.id,
      fileName: completed.media.fileName,
    };
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");
    setSuccess("");

    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const cleanAffiliateUrl = affiliateUrl.trim();

    const cleanSellingPrice = sellingPrice.trim();
    const cleanOriginalPrice = originalPrice.trim();
    const cleanCurrency = currency.trim().toUpperCase();

    if (cleanName.length < 2) {
      setError(
        "Product Name must contain at least 2 characters."
      );
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      setError(
        "Enter a valid lowercase Product URL Slug."
      );
      return;
    }

    try {
      const parsedUrl = new URL(cleanAffiliateUrl);

      if (
        !["http:", "https:"].includes(parsedUrl.protocol)
      ) {
        throw new Error("Invalid Affiliate URL.");
      }
    } catch {
      setError(
        "Enter a valid HTTP or HTTPS Affiliate URL."
      );
      return;
    }

    if (!validatePrice(cleanSellingPrice)) {
      setError(
        "Enter a valid Selling Price with up to 2 decimal places."
      );
      return;
    }

    if (!validatePrice(cleanOriginalPrice)) {
      setError(
        "Enter a valid Original Price with up to 2 decimal places."
      );
      return;
    }

    if (
      cleanOriginalPrice &&
      !cleanSellingPrice
    ) {
      setError(
        "Selling Price is required when Original Price is entered."
      );
      return;
    }

    if (
      cleanSellingPrice &&
      cleanOriginalPrice &&
      Number(cleanOriginalPrice) <= Number(cleanSellingPrice)
    ) {
      setError(
        "Original Price must be greater than Selling Price."
      );
      return;
    }

    if (!/^[A-Z]{3}$/.test(cleanCurrency)) {
      setError(
        "Currency must be a 3-letter code, for example INR."
      );
      return;
    }

    if (!mainImage) {
      setError("Main Product Image is required.");
      return;
    }

    if (!collectionId || !subcategoryId) {
      setError(
        "Select a Fashion Collection and Fashion Category."
      );
      return;
    }

    if (galleryImages.length > MAX_GALLERY) {
      setError(
        `You can add up to ${MAX_GALLERY} gallery images.`
      );
      return;
    }

    const selectedFiles = [
      mainImage,
      ...galleryImages,
    ];

    if (
      selectedFiles.some(
        (file) => !ALLOWED_TYPES.includes(file.type)
      )
    ) {
      setError(
        "One or more selected files have an unsupported format."
      );
      return;
    }

    if (
      selectedFiles.some(
        (file) => file.size <= 0 || file.size > MAX_SIZE
      )
    ) {
      setError(
        "Each image must be between 1 byte and 6 MB."
      );
      return;
    }

    setSubmitting(true);

    try {
      setUploadProgress(
        "Uploading Main Product Image..."
      );

      const uploadedMain = await uploadImage(mainImage);

      const uploadedGallery: UploadedMedia[] = [];

      for (
        let index = 0;
        index < galleryImages.length;
        index++
      ) {
        setUploadProgress(
          `Uploading Gallery Image ${index + 1} of ${galleryImages.length}...`
        );

        uploadedGallery.push(
          await uploadImage(galleryImages[index])
        );
      }

      setUploadProgress("Submitting Fashion Product...");

      const response = await fetch(
        "/api/seller/fashion-products",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "FASHION",
            name: cleanName,
            slug: cleanSlug,
            affiliateUrl: cleanAffiliateUrl,

            sellingPrice: cleanSellingPrice || null,
            originalPrice: cleanOriginalPrice || null,
            currency: cleanCurrency,

            mainImageId: uploadedMain.id,
            collectionId,
            subcategoryId,
            availability,
            season,

            galleryImages: uploadedGallery.map(
              (media, index) => ({
                mediaId: media.id,
                colorName: `Gallery image ${index + 1}`,
              })
            ),
          }),
        }
      );

      const result = await readResponse(response);

      setSuccess(
        result.message ||
          "Fashion Product submitted successfully."
      );

      resetForm();

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Fashion Product submission failed."
      );
    } finally {
      setSubmitting(false);
      setUploadProgress("");
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>

        <Link
          href="/seller/dashboard"
          className="back"
        >
          ← Seller Dashboard
        </Link>
      </header>

      <section className="hero">
        <span className="eyebrow">
          FASHION MARKETPLACE / SELLER CENTER
        </span>

        <h1>
          Fashion <span>Products</span>
        </h1>

        <p>
          Submit Fashion products with images, collection and category.
          Products remain private until the applicable publishing approval.
        </p>

        <Link
          href="/seller/dashboard/fashion/analytics"
          className="analytics-link"
        >
          <span>▥</span>
          Fashion Analytics
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      {error && (
        <div
          className="notice error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="notice success"
          role="status"
        >
          {success}
        </div>
      )}

      <section className="panel">
        <div className="heading">
          <div>
            <span className="eyebrow">
              NEW SUBMISSION
            </span>

            <h2>Upload Fashion Product</h2>
          </div>

          <span className="tag">
            FASHION ONLY
          </span>
        </div>

        {optionsLoading ? (
          <p className="muted">
            Loading Admin-configured options...
          </p>
        ) : collections.length === 0 ||
          categories.length === 0 ? (
          <div className="empty">
            <strong>
              Fashion upload options are not available yet.
            </strong>

            <p>
              Admin must activate at least one Fashion Collection and
              Fashion Category before product submission.
            </p>

            <button
              type="button"
              className="secondary"
              onClick={() => void loadOptions()}
            >
              Reload Options
            </button>
          </div>
        ) : (
          <form
            className="form"
            onSubmit={handleSubmit}
          >
            <label>
              Product Name *
              <input
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(event) => {
                  const value = event.target.value;

                  setName(value);

                  if (!slugEdited) {
                    setSlug(makeSlug(value));
                  }
                }}
                placeholder="Enter Fashion Product Name"
              />
            </label>

            <label>
              Product URL Slug *
              <input
                required
                maxLength={140}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={slug}
                onChange={(event) => {
                  setSlug(
                    event.target.value.toLowerCase()
                  );

                  setSlugEdited(true);
                }}
                placeholder="fashion-product-name"
              />
            </label>

            <label>
              Affiliate URL *
              <input
                required
                type="url"
                maxLength={2000}
                value={affiliateUrl}
                onChange={(event) =>
                  setAffiliateUrl(event.target.value)
                }
                placeholder="https://example.com/product"
              />

              <small>
                This URL is used by the Go to Shop button.
              </small>
            </label>

            <div className="price-section">
              <div className="price-heading">
                <strong>Product Pricing</strong>
                <small>
                  Enter the current product prices.
                </small>
              </div>

              <label>
                Selling Price
                <input
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  inputMode="decimal"
                  value={sellingPrice}
                  onChange={(event) =>
                    setSellingPrice(event.target.value)
                  }
                  placeholder="Enter Selling Price"
                />
                <small>
                  The current price customers will see.
                </small>
              </label>

              <label>
                Original Price
                <input
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  inputMode="decimal"
                  value={originalPrice}
                  onChange={(event) =>
                    setOriginalPrice(event.target.value)
                  }
                  placeholder="Enter Original Price"
                />
                <small>
                  Optional. Must be greater than Selling Price.
                </small>
              </label>

              <label>
                Currency
                <input
                  type="text"
                  required
                  maxLength={3}
                  minLength={3}
                  value={currency}
                  onChange={(event) =>
                    setCurrency(
                      event.target.value
                        .replace(/[^a-zA-Z]/g, "")
                        .slice(0, 3)
                        .toUpperCase()
                    )
                  }
                  placeholder="INR"
                />
                <small>
                  Use a 3-letter currency code. Default: INR.
                </small>
              </label>

              {sellingPrice.trim() !== "" &&
                originalPrice.trim() !== "" &&
                validatePrice(sellingPrice) &&
                validatePrice(originalPrice) &&
                Number(originalPrice) >
                  Number(sellingPrice) && (
                  <div className="discount-preview">
                    <span>
                      Discount Preview
                    </span>

                    <strong>
                      {Math.round(
                        ((Number(originalPrice) -
                          Number(sellingPrice)) /
                          Number(originalPrice)) *
                          100
                      )}
                      % OFF
                    </strong>
                  </div>
                )}
            </div>

            <label>
              Main Product Image *
              <input
                id="main-fashion-image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                required
                onChange={(event) => {
                  setMainImage(
                    event.target.files?.[0] || null
                  );

                  setError("");
                }}
              />

              <small>
                Required. JPEG, PNG, WebP, GIF or AVIF.
                Maximum 6 MB.
              </small>

              {mainImage && (
                <span className="file-name">
                  Selected: {mainImage.name}
                </span>
              )}
            </label>

            <label>
              Additional Gallery Images
              <input
                id="gallery-fashion-images"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                multiple
                onChange={(event) => {
                  setGalleryImages(
                    Array.from(
                      event.target.files || []
                    )
                  );

                  setError("");
                }}
              />

              <small>
                Optional. Up to 30 additional images.
                Each image maximum 6 MB.
              </small>

              {galleryImages.length > 0 && (
                <span className="file-name">
                  {galleryImages.length} image(s) selected
                </span>
              )}
            </label>

            <label>
              Fashion Collection *
              <select
                required
                value={collectionId}
                onChange={(event) =>
                  setCollectionId(event.target.value)
                }
              >
                <option value="">
                  Select Active Collection
                </option>

                {collections.map((item) => (
                  <option
                    value={item.id}
                    key={item.id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Fashion Category / Type *
              <select
                required
                value={subcategoryId}
                onChange={(event) =>
                  setSubcategoryId(event.target.value)
                }
              >
                <option value="">
                  Select Active Fashion Category
                </option>

                {categories.map((item) => (
                  <option
                    value={item.id}
                    key={item.id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Availability *
              <select
                value={availability}
                onChange={(event) =>
                  setAvailability(event.target.value)
                }
              >
                <option value="AVAILABLE">
                  Available
                </option>

                <option value="OUT_OF_STOCK">
                  Out of Stock
                </option>

                <option value="PRE_ORDER">
                  Pre-Order
                </option>
              </select>
            </label>

            <label>
              Season
              <select
                value={season}
                onChange={(event) =>
                  setSeason(event.target.value)
                }
              >
                <option value="ALL_SEASON">
                  All Season
                </option>

                <option value="SPRING">
                  Spring
                </option>

                <option value="SUMMER">
                  Summer
                </option>

                <option value="AUTUMN">
                  Autumn
                </option>

                <option value="WINTER">
                  Winter
                </option>

                <option value="MONSOON">
                  Monsoon
                </option>
              </select>
            </label>

            <div className="info-note">
              <strong>Admin Approval</strong>

              <p>
                Normal submissions remain Pending and are not publicly visible
                until Admin approval and publishing. Auto-publishing is possible
                only when Admin has enabled it for a verified seller.
              </p>
            </div>

            {uploadProgress && (
              <div
                className="progress"
                role="status"
              >
                {uploadProgress}
              </div>
            )}

            <button
              className="primary"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Please wait..."
                : "Submit Fashion Product"}
            </button>
          </form>
        )}
      </section>

      <section className="panel">
        <div className="heading">
          <div>
            <span className="eyebrow">
              YOUR SUBMISSIONS
            </span>

            <h2>Your Fashion Products</h2>
          </div>

          <button
            className="secondary"
            type="button"
            disabled={loading}
            onClick={() => void loadProducts()}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="muted">
            Loading your products...
          </p>
        ) : products.length === 0 ? (
          <div className="empty">
            <strong>
              No Fashion Products Yet
            </strong>

            <p>
              Your submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="product-list">
            {products.map((product) => {
              const currentPrice = formatPrice(
                product.sellingPrice,
                product.currency
              );

              const previousPrice = formatPrice(
                product.originalPrice,
                product.currency
              );

              return (
                <article
                  className="product-item"
                  key={product.id}
                >
                  <div className="product-info">
                    <strong>{product.name}</strong>

                    <span>/{product.slug}</span>

                    <small>
                      Main Image:{" "}
                      {product.logo?.fileName || "Uploaded"}
                    </small>

                    <small>
                      Category:{" "}
                      {product.subcategory?.name || "—"}
                    </small>

                    <small>
                      Collection:{" "}
                      {product.fashionCollectionItems
                        ?.map(
                          (item) => item.collection.name
                        )
                        .join(", ") || "—"}
                    </small>

                    <small>
                      Gallery Images:{" "}
                      {product.fashionColorImages?.length || 0}
                    </small>

                    {currentPrice && (
                      <div className="product-pricing">
                        <strong className="selling-price">
                          {currentPrice}
                        </strong>

                        {previousPrice && (
                          <span className="original-price">
                            {previousPrice}
                          </span>
                        )}

                        {product.discountPercent !== null &&
                          product.discountPercent > 0 && (
                            <span className="discount-badge">
                              {product.discountPercent}% OFF
                            </span>
                          )}
                      </div>
                    )}

                    <small>
                      Submitted:{" "}
                      {new Date(
                        product.createdAt
                      ).toLocaleDateString()}
                    </small>
                  </div>

                  <div className="product-status">
                    <span
                      className={`status ${
                        product.isVisible
                          ? "published"
                          : ""
                      }`}
                    >
                      {product.status}
                    </span>

                    <small>
                      {product.isVisible
                        ? "Public"
                        : "Not Public"}
                    </small>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer>
        <Link href="/">
          DIMENSION NEXUS
        </Link>

        <span>
          Fashion Affiliate Seller Center
        </span>
      </footer>

      <style jsx>{`
        .page {
          min-height: 100vh;
          padding: 0 15px 45px;
          color: #eefbff;
          background: radial-gradient(
              ellipse at 85% 5%,
              #0b9ba51c,
              transparent 34%
            ),
            #04131b;
        }

        .topbar {
          max-width: 1050px;
          min-height: 68px;
          margin: auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #1b3945;
        }

        .brand {
          color: #f0fbff;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .brand span,
        .hero h1 span {
          color: #38dff5;
        }

        .back {
          color: #91cbd1;
          font-size: 11px;
          text-decoration: none;
        }

        .hero {
          max-width: 1050px;
          margin: 28px auto 22px;
          padding: 26px;
          border: 1px solid #24505c;
          border-radius: 16px;
          background: linear-gradient(
            125deg,
            #102f3b,
            #071c27
          );
        }

        .eyebrow {
          color: #55dce5;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .hero h1 {
          margin: 12px 0;
          font-size: clamp(27px, 5vw, 42px);
        }

        .hero p,
        .muted {
          color: #9bb8c0;
          font-size: 12px;
          line-height: 1.8;
        }

        .analytics-link {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-top: 12px;
          padding: 12px 16px;
          border: 1px solid #287985;
          border-radius: 10px;
          color: #9bf4f7;
          background: #38dff514;
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
        }

        .analytics-link:hover {
          background: #38dff526;
          border-color: #50dce5;
        }

        .panel {
          max-width: 850px;
          margin: 0 auto 18px;
          padding: 22px;
          border: 1px solid #1b414d;
          border-radius: 15px;
          background: #081e28;
        }

        .heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }

        .heading h2 {
          margin: 8px 0 0;
          font-size: 19px;
        }

        .tag,
        .status {
          padding: 7px 10px;
          border-radius: 20px;
          color: #73e7ee;
          background: #38dff515;
          font-size: 9px;
          font-weight: 800;
          white-space: nowrap;
        }

        .form {
          display: grid;
          gap: 16px;
        }

        label {
          display: grid;
          gap: 8px;
          color: #c2d9de;
          font-size: 11px;
          font-weight: 750;
        }

        input,
        select {
          width: 100%;
          min-width: 0;
          padding: 13px;
          border: 1px solid #28505b;
          border-radius: 9px;
          outline: none;
          color: #f0fbff;
          background: #041720;
          font: inherit;
          font-size: 12px;
        }

        input:focus,
        select:focus {
          border-color: #38dff5;
        }

        input[type="file"] {
          padding: 10px;
        }

        input::file-selector-button {
          margin-right: 10px;
          padding: 8px 10px;
          border: 0;
          border-radius: 6px;
          color: #03151c;
          background: #38dff5;
          font-size: 10px;
          font-weight: 800;
        }

        label small {
          color: #7fa4ad;
          font-size: 9px;
          font-weight: 450;
        }

        .price-section {
          display: grid;
          gap: 15px;
          padding: 16px;
          border: 1px solid #24505c;
          border-radius: 11px;
          background: #041820;
        }

        .price-heading {
          display: grid;
          gap: 5px;
        }

        .price-heading strong {
          color: #9bf4f7;
          font-size: 13px;
        }

        .price-heading small {
          color: #7fa4ad;
          font-size: 10px;
        }

        .discount-preview {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 11px 12px;
          border: 1px solid #267c68;
          border-radius: 8px;
          background: #10382f;
        }

        .discount-preview span {
          color: #a6efd8;
          font-size: 10px;
        }

        .discount-preview strong {
          color: #72e6a8;
          font-size: 12px;
        }

        .file-name {
          color: #72e6a8;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .info-note {
          padding: 14px;
          border-left: 3px solid #38dff5;
          border-radius: 8px;
          background: #38dff50b;
        }

        .info-note strong {
          color: #6ce2e9;
          font-size: 11px;
        }

        .info-note p {
          margin: 6px 0 0;
          color: #a3c0c6;
          font-size: 10px;
          line-height: 1.8;
        }

        button {
          font: inherit;
          cursor: pointer;
        }

        button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .primary {
          min-height: 46px;
          padding: 12px 18px;
          border: 0;
          border-radius: 9px;
          color: #03151c;
          background: #38dff5;
          font-size: 11px;
          font-weight: 900;
        }

        .secondary {
          padding: 9px 13px;
          border: 1px solid #2b6872;
          border-radius: 20px;
          color: #9beaf0;
          background: #38dff50b;
          font-size: 10px;
        }

        .progress {
          padding: 12px;
          border: 1px solid #28505b;
          border-radius: 8px;
          color: #80eaf0;
          background: #041720;
          font-size: 11px;
        }

        .product-list {
          display: grid;
          gap: 10px;
        }

        .product-item {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          padding: 15px;
          border: 1px solid #1b414d;
          border-radius: 10px;
          background: #041820;
        }

        .product-info {
          min-width: 0;
          display: grid;
          gap: 6px;
        }

        .product-info > strong {
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .product-info > span,
        .product-info > small {
          color: #8daeb6;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .product-pricing {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 9px;
          margin: 3px 0;
        }

        .product-pricing .selling-price {
          color: #9bf4f7;
          font-size: 13px;
        }

        .product-pricing .original-price {
          color: #8daeb6;
          font-size: 10px;
          text-decoration: line-through;
        }

        .discount-badge {
          padding: 4px 7px;
          border-radius: 5px;
          color: #72e6a8;
          background: #72e6a815;
          font-size: 9px;
          font-weight: 800;
        }

        .product-status {
          display: grid;
          justify-items: end;
          gap: 7px;
        }

        .product-status small {
          color: #8daeb6;
          font-size: 9px;
          white-space: nowrap;
        }

        .status {
          color: #f0c878;
          background: #f0c87816;
          text-transform: capitalize;
        }

        .status.published {
          color: #72e6a8;
          background: #72e6a815;
        }

        .empty {
          padding: 22px 8px;
          color: #9bb8c0;
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .empty strong {
          color: #eafaff;
        }

        .notice {
          max-width: 850px;
          margin: 14px auto;
          padding: 13px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .error {
          border: 1px solid #8d4551;
          color: #ffb7c0;
          background: #4a202a;
        }

        .success {
          border: 1px solid #267c68;
          color: #a6efd8;
          background: #10382f;
        }

        footer {
          max-width: 1050px;
          margin: 28px auto 0;
          padding-top: 17px;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          border-top: 1px solid #1b3945;
          color: #7898a0;
          font-size: 9px;
        }

        footer a {
          color: #55dce5;
          text-decoration: none;
          font-weight: 850;
        }

        @media (max-width: 600px) {
          .page {
            padding-inline: 12px;
          }

          .hero {
            padding: 21px 17px;
          }

          .panel {
            padding: 16px;
          }

          .product-item {
            flex-direction: column;
          }

          .product-status {
            display: flex;
            align-items: center;
            justify-items: start;
          }
        }
      `}</style>
    </main>
  );
}
