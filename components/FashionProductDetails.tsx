
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { useLanguage, type SiteLanguage } from "@/components/LanguageProvider";

type FashionMediaItem = {
  id: string;
  name: string;
  altText: string | null;
  mediaType: string;
  mimeType: string | null;
  url: string | null;
};

type FashionColorImage = FashionMediaItem & {
  mediaId: string;
  colorName: string;
  displayOrder: number;
};

type Props = {
  name: string;
  slug: string;
  typeLabel: string;
  categoryName: string;
  subcategoryName: string | null;
  status: string;
  shortDescription: string | null;
  descriptionPreview: string;
  logoUrl: string | null;
  logoAlt: string | null;
  imageGalleryItems: FashionMediaItem[];
  colorGalleryItems: FashionColorImage[];
  videoGalleryItems: FashionMediaItem[];
  actionUrl: string | null;
  actionLabel: string;
  comingSoon: boolean;
  sellingPrice?: number | null;
  originalPrice?: number | null;
  currency?: string;
  discountPercent?: number | null;
};

type LikeResponse = {
  success: boolean;
  count?: number;
  liked?: boolean;
  message?: string;
};

function formatFashionPrice(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export default function FashionProductDetails({
  name,
  slug,
  categoryName,
  subcategoryName,
  status,
  shortDescription,
  descriptionPreview,
  logoUrl,
  logoAlt,
  imageGalleryItems,
  colorGalleryItems,
  actionUrl,
  actionLabel,
  comingSoon,
  sellingPrice = null,
  originalPrice = null,
  currency = "INR",
  discountPercent = null,
}: Props) {
  const { language } = useLanguage();

  const ui: Record<
    SiteLanguage,
    {
      eyebrow: string;
      information: string;
      back: string;
      footer: string;
      likeError: string;
      available: string;
      published: string;
      comingSoon: string;
    }
  > = {
    EN: {
      eyebrow: "DIMENSION NEXUS / FASHION",
      information: "Product Information",
      back: "← Back to Fashion Collections",
      footer: "Innovating Beyond Dimensions.",
      likeError: "Unable to like this product.",
      available: "AVAILABLE",
      published: "PUBLISHED",
      comingSoon: "COMING SOON",
    },
    "বাংলা": {
      eyebrow: "ডাইমেনশন নেক্সাস / ফ্যাশন",
      information: "পণ্যের তথ্য",
      back: "← ফ্যাশন কালেকশনে ফিরে যান",
      footer: "সীমার বাইরে উদ্ভাবন।",
      likeError: "পণ্যটি লাইক করা যায়নি।",
      available: "পাওয়া যাচ্ছে",
      published: "প্রকাশিত",
      comingSoon: "শীঘ্রই আসছে",
    },
    "हिन्दी": {
      eyebrow: "डाइमेंशन नेक्सस / फैशन",
      information: "उत्पाद की जानकारी",
      back: "← फैशन कलेक्शन पर वापस जाएँ",
      footer: "आयामों से परे नवाचार।",
      likeError: "इस उत्पाद को लाइक नहीं किया जा सका।",
      available: "उपलब्ध",
      published: "प्रकाशित",
      comingSoon: "जल्द आ रहा है",
    },
    ES: {
      eyebrow: "DIMENSION NEXUS / MODA",
      information: "Información del producto",
      back: "← Volver a las colecciones de moda",
      footer: "Innovando más allá de las dimensiones.",
      likeError: "No se pudo indicar que te gusta este producto.",
      available: "DISPONIBLE",
      published: "PUBLICADO",
      comingSoon: "PRÓXIMAMENTE",
    },
    FR: {
      eyebrow: "DIMENSION NEXUS / MODE",
      information: "Informations sur le produit",
      back: "← Retour aux collections de mode",
      footer: "Innover au-delà des dimensions.",
      likeError: "Impossible d’aimer ce produit.",
      available: "DISPONIBLE",
      published: "PUBLIÉ",
      comingSoon: "BIENTÔT DISPONIBLE",
    },
    AR: {
      eyebrow: "دايمنشن نيكسس / أزياء",
      information: "معلومات المنتج",
      back: "← العودة إلى مجموعات الأزياء",
      footer: "ابتكار يتجاوز الأبعاد.",
      likeError: "تعذّر الإعجاب بهذا المنتج.",
      available: "متوفر",
      published: "منشور",
      comingSoon: "قريباً",
    },
    "中文": {
      eyebrow: "DIMENSION NEXUS / 时尚",
      information: "产品信息",
      back: "← 返回时尚系列",
      footer: "创新超越维度。",
      likeError: "无法点赞此商品。",
      available: "有货",
      published: "已发布",
      comingSoon: "即将推出",
    },
  };

  const labels = ui[language];

  const translatedStatus =
    status === "AVAILABLE"
      ? labels.available
      : status === "PUBLISHED"
        ? labels.published
        : status === "COMING SOON"
          ? labels.comingSoon
          : status;

  const formattedSellingPrice =
    sellingPrice !== null && Number.isFinite(sellingPrice)
      ? formatFashionPrice(sellingPrice, currency)
      : null;

  const formattedOriginalPrice =
    originalPrice !== null && Number.isFinite(originalPrice)
      ? formatFashionPrice(originalPrice, currency)
      : null;

  const showPrice =
    formattedSellingPrice !== null ||
    (formattedOriginalPrice !== null &&
      sellingPrice !== null &&
      originalPrice !== null &&
      originalPrice > sellingPrice);

  const colorImages = colorGalleryItems
    .filter((item) => item.mediaType === "IMAGE" && Boolean(item.url))
    .map((item) => ({
      id: `color-${item.id}`,
      url: item.url as string,
      alt: item.altText || item.colorName || item.name || name,
    }));

  const regularImages = imageGalleryItems
    .filter((item) => item.mediaType === "IMAGE" && Boolean(item.url))
    .map((item) => ({
      id: item.id,
      url: item.url as string,
      alt: item.altText || item.name || name,
    }));

  const sourceImages =
    colorImages.length > 0
      ? [
          ...(logoUrl
            ? [
                {
                  id: "main-product-image",
                  url: logoUrl,
                  alt: logoAlt || name,
                },
              ]
            : []),
          ...colorImages,
        ]
      : [
          ...(logoUrl
            ? [
                {
                  id: "main-product-image",
                  url: logoUrl,
                  alt: logoAlt || name,
                },
              ]
            : []),
          ...regularImages,
        ];

  const images = sourceImages.filter(
    (item, index, array) =>
      array.findIndex((candidate) => candidate.url === item.url) === index
  );

  const [activeImage, setActiveImage] = useState(0);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [likeError, setLikeError] = useState("");

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const likeEndpoint =
    `/api/fashion/products/${encodeURIComponent(slug)}/like`;

  const goEndpoint =
    `/api/fashion/products/${encodeURIComponent(slug)}/go`;

  useEffect(() => {
    let cancelled = false;

    async function loadLikes() {
      try {
        const response = await fetch(likeEndpoint, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });

        const data: LikeResponse = await response.json();

        if (!response.ok || !data.success || cancelled) return;

        setLikeCount(data.count || 0);
        setLiked(Boolean(data.liked));
      } catch {
        // Keep the current Like state if the API is unavailable.
      }
    }

    void loadLikes();

    return () => {
      cancelled = true;
    };
  }, [likeEndpoint]);

  async function toggleLike() {
    if (liked || likeLoading) return;

    setLikeLoading(true);
    setLikeError("");

    try {
      const response = await fetch(likeEndpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data: LikeResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || labels.likeError);
      }

      setLikeCount(data.count ?? likeCount + 1);
      setLiked(Boolean(data.liked ?? true));
    } catch (error) {
      setLikeError(
        error instanceof Error ? error.message : labels.likeError
      );
    } finally {
      setLikeLoading(false);
    }
  }

  function trackShopClick() {
    if (!actionUrl) return;

    void fetch(goEndpoint, {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
      },
    }).catch(() => {
      // Analytics failure must not block the Affiliate URL.
    });
  }

  function showPreviousImage() {
    if (images.length < 2) return;

    setActiveImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  }

  function showNextImage() {
    if (images.length < 2) return;

    setActiveImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    );
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    touchStartY.current = event.touches[0]?.clientY ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const endX = event.changedTouches[0]?.clientX;
    const endY = event.changedTouches[0]?.clientY;

    if (endX === undefined || endY === undefined) return;

    const deltaX = endX - touchStartX.current;
    const deltaY = endY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY)) return;

    if (deltaX < 0) {
      showNextImage();
    } else {
      showPreviousImage();
    }
  }

  return (
    <main className="fashion-product-detail">
      <SiteHeader variant="back" backHref="/fashion" />

      <section className="fashion-detail-main">
        <div className="fashion-detail-title">
          <span className="fashion-eyebrow">
            {labels.eyebrow}
          </span>

          <h1>{name}</h1>

          <p className="fashion-category">
            {categoryName}
            {subcategoryName ? ` / ${subcategoryName}` : ""}
          </p>

          <span className="fashion-product-status">
            {translatedStatus}
          </span>
        </div>

        <div className="fashion-image-area">
          {images.length > 0 ? (
            <>
              <div
                className="fashion-main-image"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[activeImage]?.url || images[0].url}
                  alt={images[activeImage]?.alt || name}
                  draggable={false}
                />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-arrow previous"
                      onClick={showPreviousImage}
                      aria-label="Previous image"
                    >
                      ‹
                    </button>

                    <button
                      type="button"
                      className="gallery-arrow next"
                      onClick={showNextImage}
                      aria-label="Next image"
                    >
                      ›
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className={`fashion-like ${liked ? "liked" : ""}`}
                  onClick={() => void toggleLike()}
                  disabled={liked || likeLoading}
                  aria-label={liked ? "Already liked" : "Like product"}
                  aria-pressed={liked}
                >
                  <span>{liked ? "♥" : "♡"}</span>
                  <small>{likeCount.toLocaleString()}</small>
                </button>

                {images.length > 1 && (
                  <span className="fashion-image-counter">
                    {activeImage + 1} / {images.length}
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <>
                  <div className="fashion-gallery-dots">
                    {images.map((image, index) => (
                      <button
                        type="button"
                        key={image.id}
                        className={activeImage === index ? "active" : ""}
                        onClick={() => setActiveImage(index)}
                        aria-label={`Show image ${index + 1}`}
                        aria-current={activeImage === index}
                      />
                    ))}
                  </div>

                  <div className="fashion-gallery-thumbnails">
                    {images.map((image, index) => (
                      <button
                        type="button"
                        key={image.id}
                        className={activeImage === index ? "selected" : ""}
                        onClick={() => setActiveImage(index)}
                        aria-label={`Select image ${index + 1}`}
                        aria-current={activeImage === index}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.url} alt={image.alt} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="fashion-image-placeholder">
              <span>✦</span>
            </div>
          )}
        </div>

        {showPrice && (
          <section className="fashion-price-section" aria-label="Product price">
            {formattedSellingPrice && (
              <div className="fashion-current-price">
                {formattedSellingPrice}
              </div>
            )}

            {formattedOriginalPrice &&
              sellingPrice !== null &&
              originalPrice !== null &&
              originalPrice > sellingPrice && (
                <div className="fashion-price-comparison">
                  <span className="fashion-original-price">
                    {formattedOriginalPrice}
                  </span>

                  {discountPercent !== null && discountPercent > 0 && (
                    <span className="fashion-discount">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              )}
          </section>
        )}

        {shortDescription && (
          <p className="fashion-short-description">{shortDescription}</p>
        )}

        {descriptionPreview && (
          <section className="fashion-description-section">
            <h2>{labels.information}</h2>

            <div className="fashion-description-preview">
              <iframe
                title={`${name} product information`}
                srcDoc={descriptionPreview}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          </section>
        )}

        {likeError && (
          <p className="fashion-like-error" role="alert">
            {likeError}
          </p>
        )}

        <div className="fashion-detail-actions">
          {comingSoon ? (
            <span className="fashion-shop-disabled">Coming Soon</span>
          ) : actionUrl ? (
            <a
              href={actionUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="fashion-shop-button"
              onClick={trackShopClick}
            >
              {actionLabel || "Go to Shop"} <span>↗</span>
            </a>
          ) : (
            <span className="fashion-shop-disabled">
              Affiliate Link Unavailable
            </span>
          )}
        </div>

        <Link href="/fashion" className="fashion-back-bottom">
          {labels.back}
        </Link>
      </section>

      <footer className="fashion-detail-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>{labels.footer}</span>
      </footer>

      <style>{`
        .fashion-product-detail {
          min-height: 100vh;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 88% 10%,var(--aurora-one),transparent 34%),
            radial-gradient(ellipse at 8% 58%,var(--aurora-two),transparent 36%),
            var(--bg);
          color: var(--text);
        }

        .fashion-detail-main {
          width: min(850px, 100%);
          margin: 0 auto;
          padding: 35px 20px 65px;
        }

        .fashion-detail-title {
          text-align: center;
          margin-bottom: 22px;
        }

        .fashion-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 3px;
        }

        .fashion-detail-title h1 {
          margin: 12px 0 8px;
          font-size: clamp(27px, 5vw, 43px);
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .fashion-category,
        .fashion-short-description {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.7;
          text-align: center;
        }

        .fashion-product-status {
          display: inline-block;
          margin-top: 8px;
          color: var(--green);
          font-size: 10px;
          font-weight: 800;
        }

        .fashion-image-area {
          width: 100%;
        }

        .fashion-main-image {
          position: relative;
          display: grid;
          place-items: center;
          min-height: 280px;
          max-height: 720px;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 16px;
          background: var(--panel);
          touch-action: pan-y;
          user-select: none;
        }

        .fashion-main-image > img {
          width: 100%;
          height: 100%;
          position: absolute;
          inset: 0;
          object-fit: contain;
          pointer-events: none;
        }

        .fashion-image-counter {
          position: absolute;
          left: 13px;
          bottom: 13px;
          z-index: 2;
          padding: 6px 10px;
          border-radius: 20px;
          background: color-mix(in srgb, var(--surface-strong) 88%, transparent);
          color: var(--text);
          font-size: 11px;
          font-weight: 800;
        }

        .fashion-image-placeholder {
          display: grid;
          place-items: center;
          aspect-ratio: 4 / 5;
          width: 100%;
          border-radius: 16px;
          background: var(--panel);
          color: var(--cyan);
          font-size: 80px;
        }

        .gallery-arrow {
          position: absolute;
          top: 50%;
          z-index: 2;
          width: 40px;
          height: 40px;
          transform: translateY(-50%);
          border: 1px solid var(--line);
          border-radius: 50%;
          background: color-mix(in srgb, var(--surface-strong) 88%, transparent);
          color: var(--text);
          font-size: 28px;
          cursor: pointer;
        }

        .gallery-arrow.previous { left: 12px; }
        .gallery-arrow.next { right: 12px; }

        .fashion-like {
          position: absolute;
          top: 14px;
          right: 14px;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 7px;
          min-width: 54px;
          min-height: 43px;
          padding: 7px 11px;
          border: 1px solid var(--line);
          border-radius: 30px;
          background: color-mix(in srgb, var(--surface-strong) 92%, transparent);
          color: var(--text);
          cursor: pointer;
        }

        .fashion-like span { font-size: 22px; line-height: 1; }
        .fashion-like small { font-size: 11px; font-weight: 800; }

        .fashion-like.liked {
          color: #fb7185;
          border-color: #fb7185;
        }

        .fashion-like:disabled {
          cursor: default;
          opacity: .95;
        }

        .fashion-gallery-dots {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 9px;
          padding: 17px 0 5px;
        }

        .fashion-gallery-dots button {
          width: 7px;
          height: 7px;
          padding: 0;
          border: 0;
          border-radius: 20px;
          background: var(--muted);
          cursor: pointer;
        }

        .fashion-gallery-dots button.active {
          width: 22px;
          background: var(--cyan);
        }

        .fashion-gallery-thumbnails {
          display: flex;
          justify-content: flex-start;
          gap: 10px;
          overflow-x: auto;
          padding: 12px 2px;
          scrollbar-width: thin;
        }

        .fashion-gallery-thumbnails button {
          flex: 0 0 65px;
          width: 65px;
          height: 78px;
          padding: 3px;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 8px;
          background: var(--panel);
          cursor: pointer;
        }

        .fashion-gallery-thumbnails button.selected {
          border: 2px solid var(--cyan);
        }

        .fashion-gallery-thumbnails img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 5px;
        }

        .fashion-price-section {
          display: grid;
          justify-items: center;
          gap: 9px;
          margin: 22px 0 4px;
          text-align: center;
        }

        .fashion-current-price {
          color: var(--heading-text);
          font-size: clamp(25px, 5vw, 34px);
          font-weight: 900;
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .fashion-price-comparison {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .fashion-original-price {
          color: var(--muted);
          font-size: 14px;
          text-decoration: line-through;
        }

        .fashion-discount {
          padding: 5px 10px;
          border: 1px solid rgba(76,227,160,.25);
          border-radius: 20px;
          background: rgba(76,227,160,.09);
          color: #72e6b0;
          font-size: 10px;
          font-weight: 900;
        }

        .fashion-description-section {
          margin-top: 28px;
        }

        .fashion-description-section h2 {
          margin-bottom: 12px;
          font-size: 16px;
        }

        .fashion-description-preview {
          width: 100%;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: #fff;
        }

        .fashion-description-preview iframe {
          display: block;
          width: 100%;
          min-height: 420px;
          border: 0;
          background: #fff;
        }

        .fashion-like-error {
          color: #fca5a5;
          text-align: center;
          font-size: 12px;
        }

        .fashion-detail-actions {
          display: flex;
          justify-content: center;
          margin-top: 22px;
        }

        .fashion-shop-button,
        .fashion-shop-disabled {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: min(100%, 360px);
          min-height: 52px;
          padding: 12px 20px;
          border: 1px solid #38dff5;
          border-radius: 9px;
          background: #38dff5;
          color: #04131b;
          text-decoration: none;
          font-size: 13px;
          font-weight: 900;
        }

        .fashion-shop-disabled {
          border-color: var(--line);
          background: var(--panel);
          color: var(--muted);
        }

        .fashion-back-bottom {
          display: block;
          width: fit-content;
          margin: 28px auto 0;
          color: var(--cyan);
          text-decoration: none;
          font-size: 11px;
        }

        .fashion-detail-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding: 22px 20px;
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-detail-footer a {
          color: var(--cyan);
          text-decoration: none;
          font-weight: 900;
          letter-spacing: 1px;
        }

        @media (max-width: 600px) {
          .fashion-detail-main {
            padding: 28px 13px 50px;
          }

          .fashion-main-image {
            min-height: 240px;
            border-radius: 11px;
          }

          .fashion-description-preview iframe {
            min-height: 360px;
          }

          .fashion-detail-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
