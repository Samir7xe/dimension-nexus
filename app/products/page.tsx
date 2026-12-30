
"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import {
  useLanguage,
  type SiteLanguage,
} from "@/components/LanguageProvider";
import { useProductData } from "@/components/ProductDataProvider";

type ProductImage = {
  id: string;
  fileUrl: string;
  altText: string | null;
  mediaType?: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  type: string;
  publishedAt?: string | null;
  sellingPrice: string | number | null;
  originalPrice: string | number | null;
  currency?: string | null;
  weeklyOfferActive?: boolean;
  logo: ProductImage | null;
  mediaItems: {
    id: string;
    displayOrder: number;
    media: ProductImage;
  }[];
};

const TRANSLATIONS: Partial<
  Record<SiteLanguage, Record<string, string>>
> = {
  EN: {
    eyebrow: "DIMENSION NEXUS / FASHION",
    loading: "Loading fashion products...",
    errorTitle: "Unable to load fashion products",
    errorMessage: "Please check your connection and try again.",
    retry: "Try Again",
    emptyTitle: "No Fashion Products Found",
    emptyMessage: "Published fashion products will appear here.",
    footer: "Innovating Beyond Dimensions.",
  },
  "বাংলা": {
    eyebrow: "ডাইমেনশন নেক্সাস / ফ্যাশন",
    loading: "ফ্যাশন প্রোডাক্ট লোড হচ্ছে...",
    errorTitle: "ফ্যাশন প্রোডাক্ট লোড করা যায়নি",
    errorMessage: "ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    emptyTitle: "কোনো ফ্যাশন প্রোডাক্ট পাওয়া যায়নি",
    emptyMessage: "প্রকাশিত ফ্যাশন প্রোডাক্ট এখানে দেখা যাবে।",
    footer: "মাত্রার সীমানা পেরিয়ে উদ্ভাবন।",
  },
  "हिन्दी": {
    eyebrow: "DIMENSION NEXUS / FASHION",
    loading: "फैशन उत्पाद लोड हो रहे हैं...",
    errorTitle: "फैशन उत्पाद लोड नहीं हो सके",
    errorMessage: "कनेक्शन जांचें और फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
    emptyTitle: "कोई फैशन उत्पाद नहीं मिला",
    emptyMessage: "प्रकाशित फैशन उत्पाद यहां दिखाई देंगे।",
    footer: "आयामों से आगे नवाचार।",
  },
};

function formatPrice(
  value: string | number | null | undefined,
  currency = "INR"
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function getDiscount(
  sellingPrice: string | number | null,
  originalPrice: string | number | null
): number | null {
  if (
    sellingPrice === null ||
    originalPrice === null ||
    sellingPrice === "" ||
    originalPrice === ""
  ) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    original <= 0 ||
    selling < 0 ||
    original <= selling
  ) {
    return null;
  }

  return Math.round(((original - selling) / original) * 100);
}

function getProductImage(product: Product): ProductImage | null {
  if (product.logo?.fileUrl) {
    return product.logo;
  }

  const firstImage = product.mediaItems
    ?.slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .find((item) => item.media?.fileUrl);

  return firstImage?.media || null;
}

/**
 * Keep the three latest Fashion products at the beginning.
 * Randomize only the remaining Fashion products.
 */
function getLatestAndRandomProducts(
  products: Product[]
): Product[] {
  const sortedByLatest = [...products].sort((a, b) => {
    const dateA = a.publishedAt
      ? new Date(a.publishedAt).getTime()
      : 0;

    const dateB = b.publishedAt
      ? new Date(b.publishedAt).getTime()
      : 0;

    const validDateA = Number.isFinite(dateA) ? dateA : 0;
    const validDateB = Number.isFinite(dateB) ? dateB : 0;

    return validDateB - validDateA;
  });

  const latestThree = sortedByLatest.slice(0, 3);
  const remainingProducts = sortedByLatest.slice(3);

  // Fisher-Yates shuffle for the remaining products.
  for (let i = remainingProducts.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(
      Math.random() * (i + 1)
    );

    [
      remainingProducts[i],
      remainingProducts[randomIndex],
    ] = [
      remainingProducts[randomIndex],
      remainingProducts[i],
    ];
  }

  return [...latestThree, ...remainingProducts];
}

function FashionProductSkeleton() {
  return (
    <div className="all-products-skeleton-card" aria-hidden="true">
      <div className="all-products-skeleton-image">
        <span className="all-products-skeleton-discount skeleton-shimmer" />
        <span className="all-products-skeleton-type skeleton-shimmer" />
        <span className="all-products-skeleton-price skeleton-shimmer" />
      </div>

      <div className="all-products-skeleton-info">
        <span className="all-products-skeleton-name skeleton-shimmer" />
        <span className="all-products-skeleton-name short skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const { language } = useLanguage();

  const {
    products: cachedProducts,
    productsReady,
    productsError,
    refreshAll,
  } = useProductData();

  // All Grid must contain Fashion products only.
  // The ordering is recalculated only when the product data changes.
  const products = useMemo(() => {
    const fashionProducts = (
      cachedProducts as unknown as Product[]
    ).filter(
      (product) => product.type === "FASHION"
    );

    return getLatestAndRandomProducts(fashionProducts);
  }, [cachedProducts]);

  const t =
    TRANSLATIONS[language] ||
    TRANSLATIONS.EN!;

  const loading = !productsReady && !productsError;
  const error = productsError && !productsReady;

  const retryLoading = useCallback(() => {
    void refreshAll();
  }, [refreshAll]);

  return (
    <main className="all-products-page">
      <div className="all-products-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="all-products-main">
        <Link
          href="/fashion/getups"
          className="all-getups-link"
        >
          All Getup sets is Here <span aria-hidden="true">→</span>
        </Link>

        <header className="all-products-heading">
          <span className="all-products-eyebrow">
            {t.eyebrow}
          </span>
        </header>

        {loading ? (
          <div
            className="all-products-grid"
            role="status"
            aria-busy="true"
            aria-label={t.loading}
          >
            {Array.from({ length: 9 }).map((_, index) => (
              <FashionProductSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="all-products-state" role="alert">
            <h2>{t.errorTitle}</h2>
            <p>{t.errorMessage}</p>

            <button
              type="button"
              onClick={retryLoading}
            >
              {t.retry}
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="all-products-empty">
            <span aria-hidden="true">✦</span>
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyMessage}</p>
          </div>
        ) : (
          <div className="all-products-grid">
            {products.map((product) => {
              const image = getProductImage(product);

              const sellingPrice = formatPrice(
                product.sellingPrice,
                product.currency || "INR"
              );

              const originalPrice = formatPrice(
                product.originalPrice,
                product.currency || "INR"
              );

              const discount = getDiscount(
                product.sellingPrice,
                product.originalPrice
              );

              return (
                <Link
                  key={product.id}
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="all-products-card"
                  aria-label={product.name}
                  onClick={() => {
                    try {
                      sessionStorage.setItem(
                        "dimension-nexus-product-origin",
                        "/products"
                      );
                    } catch {
                      // Keep product navigation working if storage is unavailable.
                    }
                  }}
                >
                  <div className="all-products-image-wrap">
                    {image?.fileUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image.fileUrl}
                        alt={image.altText || product.name}
                        className="all-products-image"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="all-products-image-placeholder">
                        <span aria-hidden="true">✦</span>
                      </div>
                    )}

                    {discount !== null && (
                      <span className="all-products-discount">
                        {discount}% OFF
                      </span>
                    )}

                    <span className="all-products-type">
                      FASHION
                    </span>

                    {product.weeklyOfferActive === true && (
                      <span
                        className="all-products-weekly-offer-star"
                        aria-label="Weekly Best Deal"
                        title="Weekly Best Deal"
                      >
                        ★
                      </span>
                    )}

                    {(sellingPrice || originalPrice) && (
                      <span className="all-products-pricing-overlay">
                        {sellingPrice && (
                          <span className="all-products-selling-price">
                            {sellingPrice}
                          </span>
                        )}

                        {originalPrice && discount !== null && (
                          <span className="all-products-original-price">
                            {originalPrice}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="all-products-card-info">
                    <h2>{product.name}</h2>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <footer className="all-products-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>{t.footer}</span>
      </footer>

      <style>{`
        .all-products-page {
          min-height: 100vh;
          min-height: 100dvh;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 88% 8%,
              var(--aurora-one),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 55%,
              var(--aurora-two),
              transparent 36%
            ),
            var(--bg);
        }

        .all-products-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .all-products-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 12px 22px 70px;
        }

        .all-products-heading {
          margin: 0 0 13px;
        }

        .all-products-eyebrow {
          display: block;
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .all-getups-link {
          width: 360px;
          max-width: 100%;
          height: 50px;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin: 0 auto 22px;
          border: 1px solid var(--cyan);
          border-radius: 10px;
          background: var(--panel);
          color: var(--text);
          font-size: 13px;
          font-weight: 850;
          text-decoration: none;
          transition:
            background .2s ease,
            border-color .2s ease,
            color .2s ease;
        }

        .all-getups-link:hover {
          border-color: var(--cyan);
          background: rgba(56, 223, 245, .1);
          color: var(--cyan);
        }

        .all-products-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .all-products-card {
          display: block;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
          color: inherit;
          text-decoration: none;
          transition:
            border-color .2s ease,
            transform .2s ease;
        }

        .all-products-card:hover {
          border-color: rgba(56,223,245,.55);
          transform: translateY(-2px);
        }

        .all-products-image-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .all-products-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .all-products-card:hover .all-products-image {
          transform: scale(1.035);
        }

        .all-products-image-placeholder {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          background: var(--surface);
          color: var(--cyan);
          font-size: 34px;
        }

        .all-products-discount {
          position: absolute;
          top: 8px;
          left: 8px;
          padding: 5px 7px;
          border: 1px solid rgba(76,227,160,.35);
          border-radius: 6px;
          background: rgba(4,19,27,.82);
          color: #86f5b8;
          font-size: 8px;
          font-weight: 900;
          backdrop-filter: blur(8px);
        }

        .all-products-type {
          position: absolute;
          top: 8px;
          right: 8px;
          max-width: calc(100% - 16px);
          overflow: hidden;
          padding: 5px 7px;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 6px;
          background: rgba(4,19,27,.78);
          color: #eafaff;
          font-size: 8px;
          font-weight: 800;
          text-overflow: ellipsis;
          white-space: nowrap;
          backdrop-filter: blur(8px);
        }

        .all-products-weekly-offer-star {
          position: absolute;
          top: 35px;
          right: 8px;
          z-index: 3;
          display: grid;
          width: 25px;
          height: 25px;
          place-items: center;
          border: 1px solid rgba(255, 211, 92, .65);
          border-radius: 7px;
          background: rgba(4, 19, 27, .88);
          color: #ffd45e;
          font-size: 17px;
          line-height: 1;
          text-shadow: 0 0 9px rgba(255, 205, 75, .65);
          box-shadow: 0 2px 10px rgba(0, 0, 0, .2);
          backdrop-filter: blur(8px);
          pointer-events: none;
        }

        .all-products-pricing-overlay {
          position: absolute;
          bottom: 7px;
          left: 7px;
          z-index: 2;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 5px;
          width: fit-content;
          max-width: calc(100% - 14px);
          padding: 3px 5px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 4px;
          background: rgba(0,0,0,.68);
          color: #fff;
          line-height: 1.25;
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        .all-products-selling-price {
          color: #70f0e1;
          font-size: 9px;
          font-weight: 850;
          white-space: nowrap;
        }

        .all-products-original-price {
          color: rgba(255,255,255,.68);
          font-size: 7px;
          font-weight: 550;
          text-decoration: line-through;
          white-space: nowrap;
        }

        .all-products-card-info {
          padding: 10px 10px 12px;
        }

        .all-products-card-info h2 {
          display: -webkit-box;
          min-height: 20px;
          margin: 0;
          overflow: hidden;
          color: var(--text);
          font-size: 12px;
          font-weight: 850;
          line-height: 1.5;
          overflow-wrap: anywhere;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .all-products-skeleton-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
        }

        .all-products-skeleton-image {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .skeleton-shimmer {
          position: relative;
          display: block;
          overflow: hidden;
          background: rgba(125, 165, 180, .16);
        }

        .skeleton-shimmer::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(150, 220, 230, .15),
            transparent
          );
          animation: fashionSkeletonShimmer 1.5s ease-in-out infinite;
        }

        .all-products-skeleton-discount {
          position: absolute;
          top: 8px;
          left: 8px;
          width: 43px;
          height: 17px;
          border-radius: 5px;
        }

        .all-products-skeleton-type {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 48px;
          height: 17px;
          border-radius: 5px;
        }

        .all-products-skeleton-price {
          position: absolute;
          bottom: 7px;
          left: 7px;
          width: 83px;
          height: 17px;
          border-radius: 4px;
        }

        .all-products-skeleton-info {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 10px 10px 12px;
        }

        .all-products-skeleton-name {
          width: 88%;
          height: 10px;
          border-radius: 5px;
        }

        .all-products-skeleton-name.short {
          width: 54%;
        }

        @keyframes fashionSkeletonShimmer {
          100% {
            transform: translateX(100%);
          }
        }

        .all-products-state,
        .all-products-empty {
          padding: 48px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--surface);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .all-products-state h2,
        .all-products-empty h2 {
          color: var(--text);
          font-size: 18px;
        }

        .all-products-state button {
          margin-top: 12px;
          padding: 10px 17px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .all-products-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .all-products-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .all-products-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 700px) {
          .all-products-main {
            padding: 10px 13px 55px;
          }

          .all-products-grid {
            gap: 8px;
          }

          .all-products-card,
          .all-products-skeleton-card {
            border-radius: 8px;
          }

          .all-products-card-info {
            padding: 8px 7px 10px;
          }

          .all-products-card-info h2 {
            font-size: 10px;
          }

          .all-products-discount {
            top: 5px;
            left: 5px;
            padding: 4px 5px;
            font-size: 7px;
          }

          .all-products-type {
            top: 5px;
            right: 5px;
            padding: 4px 5px;
            font-size: 7px;
          }

          .all-products-weekly-offer-star {
            top: 29px;
            right: 5px;
            width: 22px;
            height: 22px;
            border-radius: 6px;
            font-size: 15px;
          }

          .all-products-pricing-overlay {
            bottom: 5px;
            left: 5px;
            gap: 4px;
            padding: 3px 4px;
          }

          .all-products-selling-price {
            font-size: 8px;
          }

          .all-products-original-price {
            font-size: 6px;
          }

          .all-products-skeleton-discount {
            top: 5px;
            left: 5px;
            width: 35px;
            height: 14px;
          }

          .all-products-skeleton-type {
            top: 5px;
            right: 5px;
            width: 39px;
            height: 14px;
          }

          .all-products-skeleton-price {
            bottom: 5px;
            left: 5px;
            width: 68px;
            height: 15px;
          }

          .all-products-skeleton-info {
            gap: 6px;
            padding: 8px 7px 10px;
          }

          .all-products-skeleton-name {
            height: 8px;
          }

          .all-products-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (max-width: 350px) {
          .all-products-grid {
            gap: 5px;
          }

          .all-products-card-info h2 {
            font-size: 9px;
          }

          .all-products-pricing-overlay {
            gap: 3px;
            padding: 2px 3px;
          }

          .all-products-selling-price {
            font-size: 7px;
          }

          .all-products-original-price {
            font-size: 6px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .all-products-page *,
          .all-products-page *::before,
          .all-products-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
