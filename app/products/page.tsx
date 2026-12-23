
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { useLanguage } from "@/components/LanguageProvider";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  imageAlt: string | null;
  sellingPrice: number | null;
  originalPrice: number | null;
  currency: string;
  gallery?: {
    fileUrl: string;
    altText: string | null;
  }[];
  colorGallery?: {
    id: string;
    colorName: string;
    fileUrl: string;
    altText: string;
  }[];
};

type FashionResponse = {
  success: boolean;
  products: FashionProduct[];
};

const TRANSLATIONS: Record<string, {
  loading: string;
  error: string;
  retry: string;
  empty: string;
}> = {
  EN: {
    loading: "Loading fashion products...",
    error: "Fashion products could not be loaded.",
    retry: "Try Again",
    empty: "New fashion products are coming soon.",
  },
  "বাংলা": {
    loading: "ফ্যাশন প্রোডাক্ট লোড হচ্ছে...",
    error: "ফ্যাশন প্রোডাক্ট লোড করা যায়নি।",
    retry: "আবার চেষ্টা করুন",
    empty: "নতুন ফ্যাশন প্রোডাক্ট শীঘ্রই আসছে।",
  },
  "हिन्दी": {
    loading: "फ़ैशन उत्पाद लोड हो रहे हैं...",
    error: "फ़ैशन उत्पाद लोड नहीं हो सके।",
    retry: "फिर कोशिश करें",
    empty: "नए फ़ैशन उत्पाद जल्द आ रहे हैं।",
  },
};

function getProductImage(product: FashionProduct): string | null {
  if (product.image) {
    return product.image;
  }

  const galleryImage = product.gallery?.find(
    (item) => item.fileUrl
  );

  if (galleryImage?.fileUrl) {
    return galleryImage.fileUrl;
  }

  const colorImage = product.colorGallery?.find(
    (item) => item.fileUrl
  );

  return colorImage?.fileUrl || null;
}

function formatPrice(
  amount: number,
  currency: string
): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || "INR"} ${amount.toLocaleString("en-IN")}`;
  }
}

export default function ProductsPage() {
  const { language } = useLanguage();

  const t =
    TRANSLATIONS[language] || TRANSLATIONS.EN;

  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadFashionProducts = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch(
          "/api/fashion/collections",
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        if (!response.ok) {
          throw new Error("Fashion products request failed.");
        }

        const data =
          (await response.json()) as FashionResponse;

        if (
          !data.success ||
          !Array.isArray(data.products)
        ) {
          throw new Error("Invalid fashion products response.");
        }

        if (!signal?.aborted) {
          setProducts(data.products);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        if (!signal?.aborted) {
          setProducts([]);
          setError(true);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadFashionProducts(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadFashionProducts]);

  return (
    <main className="explore-fashion-page">
      <div className="explore-fashion-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="explore-fashion-main">
        <header className="explore-fashion-heading">
          <span>DIMENSION NEXUS / EXPLORE</span>
        </header>

        {loading ? (
          <div className="explore-fashion-state" role="status">
            <span className="explore-fashion-loader" />
            {t.loading}
          </div>
        ) : error ? (
          <div className="explore-fashion-state" role="alert">
            <p>{t.error}</p>

            <button
              type="button"
              onClick={() => void loadFashionProducts()}
            >
              {t.retry}
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="explore-fashion-state">
            {t.empty}
          </div>
        ) : (
          <div className="explore-fashion-grid">
            {products.map((product) => {
              const image = getProductImage(product);

              const hasSellingPrice =
                product.sellingPrice !== null &&
                Number.isFinite(product.sellingPrice);

              const hasOriginalPrice =
                product.originalPrice !== null &&
                Number.isFinite(product.originalPrice);

              return (
                <Link
                  key={product.id}
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="explore-fashion-card"
                  aria-label={product.name}
                >
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt={product.imageAlt || product.name}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="explore-fashion-placeholder">
                      ✦
                    </span>
                  )}

                  {(hasSellingPrice || hasOriginalPrice) && (
                    <span className="explore-fashion-prices">
                      {hasSellingPrice && (
                        <span className="explore-fashion-selling-price">
                          {formatPrice(
                            product.sellingPrice!,
                            product.currency
                          )}
                        </span>
                      )}

                      {hasOriginalPrice && (
                        <span
                          className={
                            hasSellingPrice
                              ? "explore-fashion-original-price"
                              : "explore-fashion-original-price explore-fashion-original-only"
                          }
                        >
                          {formatPrice(
                            product.originalPrice!,
                            product.currency
                          )}
                        </span>
                      )}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <style>{`
        .explore-fashion-page {
          min-height: 100vh;
          min-height: 100dvh;
          color: var(--text);
          background: var(--bg);
        }

        .explore-fashion-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .explore-fashion-main {
          width: 100%;
          margin: 0;
          padding: 0;
        }

        .explore-fashion-heading {
          padding: 24px 18px 19px;
        }

        .explore-fashion-heading span {
          color: var(--cyan);
          font-size: 10px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .explore-fashion-grid {
          display: grid;
          width: 100%;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0;
          margin: 0;
          padding: 0;
        }

        .explore-fashion-card {
          position: relative;
          display: block;
          width: 100%;
          min-width: 0;
          aspect-ratio: 1 / 1;
          overflow: hidden;
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: var(--bg-soft);
          text-decoration: none;
        }

        .explore-fashion-card img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          margin: 0;
          padding: 0;
          border: 0;
        }

        .explore-fashion-prices {
          position: absolute;
          left: 5px;
          bottom: 5px;
          z-index: 2;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 4px;
          max-width: calc(100% - 10px);
          padding: 3px 5px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 4px;
          background: rgba(0,0,0,.66);
          color: #fff;
          line-height: 1.25;
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        .explore-fashion-selling-price {
          font-size: 10px;
          font-weight: 850;
          white-space: nowrap;
        }

        .explore-fashion-original-price {
          color: rgba(255,255,255,.65);
          font-size: 8px;
          font-weight: 550;
          text-decoration: line-through;
          white-space: nowrap;
        }

        .explore-fashion-original-only {
          font-size: 9px;
        }

        .explore-fashion-placeholder {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          color: var(--cyan);
          font-size: 30px;
        }

        .explore-fashion-state {
          display: flex;
          min-height: 220px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 25px 18px;
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .explore-fashion-state p {
          margin: 0;
        }

        .explore-fashion-state button {
          padding: 10px 17px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: transparent;
          color: var(--cyan);
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
        }

        .explore-fashion-loader {
          width: 25px;
          height: 25px;
          border: 2px solid var(--line);
          border-top-color: var(--cyan);
          border-radius: 50%;
          animation: explore-fashion-spin .8s linear infinite;
        }

        @keyframes explore-fashion-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .explore-fashion-page *,
          .explore-fashion-page *::before,
          .explore-fashion-page *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
