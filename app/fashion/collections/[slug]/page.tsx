
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { useLanguage, type SiteLanguage } from "@/components/LanguageProvider";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  type: string;
  shopUrl: string | null;
  image: string | null;
  imageAlt: string;
  sellingPrice?: number | string | null;
  originalPrice?: number | string | null;
  currency?: string;
  gallery: {
    fileUrl: string;
    altText: string | null;
  }[];
  displayOrder: number;
};

type FashionCollection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  products: FashionProduct[];
};

type ApiResponse = {
  success: boolean;
  message?: string;
  collections?: FashionCollection[];
  products?: FashionProduct[];
};

const COLLECTION_TRANSLATIONS: Record<SiteLanguage, Record<string, string>> = {
  EN: {
    eyebrow: "DIMENSION NEXUS / FASHION",
    loadingTitle: "Loading Collection...",
    notFound: "Collection Not Found",
    products: "PRODUCTS",
    loadingProducts: "Loading Fashion products...",
    loadMessage: "Please check your connection and try again.",
    retry: "Try Again",
    unavailable: "This collection was not found or is not currently public.",
    back: "Back to Fashion",
    noProducts: "There are no products in this collection yet.",
    view: "View",
    shop: "Go to Shop",
    linkUnavailable: "Link Unavailable",
    footer: "Innovating Beyond Dimensions.",
  },
  "বাংলা": {
    eyebrow: "ডাইমেনশন নেক্সাস / ফ্যাশন",
    loadingTitle: "কালেকশন লোড হচ্ছে...",
    notFound: "কালেকশন পাওয়া যায়নি",
    products: "টি পণ্য",
    loadingProducts: "ফ্যাশন পণ্য লোড হচ্ছে...",
    loadMessage: "ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    unavailable: "এই কালেকশনটি পাওয়া যায়নি অথবা বর্তমানে Public নয়।",
    back: "ফ্যাশনে ফিরে যান",
    noProducts: "এই কালেকশনে এখনও কোনো পণ্য নেই।",
    view: "দেখুন",
    shop: "শপে যান",
    linkUnavailable: "লিংক পাওয়া যায়নি",
    footer: "মাত্রার সীমানা পেরিয়ে উদ্ভাবন।",
  },
  "हिन्दी": {
    eyebrow: "डायमेंशन नेक्सस / फैशन",
    loadingTitle: "कलेक्शन लोड हो रहा है...",
    notFound: "कलेक्शन नहीं मिला",
    products: "उत्पाद",
    loadingProducts: "फैशन उत्पाद लोड हो रहे हैं...",
    loadMessage: "अपना कनेक्शन जांचें और फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
    unavailable: "यह कलेक्शन नहीं मिला या अभी सार्वजनिक नहीं है।",
    back: "फैशन पर वापस जाएं",
    noProducts: "इस कलेक्शन में अभी कोई उत्पाद नहीं है।",
    view: "देखें",
    shop: "शॉप पर जाएं",
    linkUnavailable: "लिंक उपलब्ध नहीं",
    footer: "आयामों से आगे नवाचार।",
  },
  ES: {
    eyebrow: "DIMENSION NEXUS / MODA",
    loadingTitle: "Cargando colección...",
    notFound: "Colección no encontrada",
    products: "PRODUCTOS",
    loadingProducts: "Cargando productos de moda...",
    loadMessage: "Comprueba tu conexión e inténtalo de nuevo.",
    retry: "Reintentar",
    unavailable: "La colección no existe o no está disponible públicamente.",
    back: "Volver a Moda",
    noProducts: "Esta colección aún no tiene productos.",
    view: "Ver",
    shop: "Ir a la tienda",
    linkUnavailable: "Enlace no disponible",
    footer: "Innovando más allá de las dimensiones.",
  },
  FR: {
    eyebrow: "DIMENSION NEXUS / MODE",
    loadingTitle: "Chargement de la collection...",
    notFound: "Collection introuvable",
    products: "PRODUITS",
    loadingProducts: "Chargement des produits...",
    loadMessage: "Vérifiez votre connexion et réessayez.",
    retry: "Réessayer",
    unavailable: "Cette collection est introuvable ou n'est pas publique actuellement.",
    back: "Retour à la mode",
    noProducts: "Cette collection ne contient pas encore de produits.",
    view: "Voir",
    shop: "Voir la boutique",
    linkUnavailable: "Lien indisponible",
    footer: "Innover au-delà des dimensions.",
  },
  AR: {
    eyebrow: "دايمنشن نيكسس / الأزياء",
    loadingTitle: "جارٍ تحميل المجموعة...",
    notFound: "المجموعة غير موجودة",
    products: "منتجات",
    loadingProducts: "جارٍ تحميل منتجات الأزياء...",
    loadMessage: "يرجى التحقق من الاتصال والمحاولة مرة أخرى.",
    retry: "حاول مرة أخرى",
    unavailable: "المجموعة غير موجودة أو ليست متاحة للعامة حاليًا.",
    back: "العودة إلى الأزياء",
    noProducts: "لا توجد منتجات في هذه المجموعة بعد.",
    view: "عرض",
    shop: "انتقل إلى المتجر",
    linkUnavailable: "الرابط غير متاح",
    footer: "الابتكار بلا حدود.",
  },
  "中文": {
    eyebrow: "DIMENSION NEXUS / 时尚",
    loadingTitle: "正在加载系列...",
    notFound: "未找到系列",
    products: "件商品",
    loadingProducts: "正在加载时尚商品...",
    loadMessage: "请检查网络连接后重试。",
    retry: "重试",
    unavailable: "未找到此系列，或此系列目前未公开。",
    back: "返回时尚页面",
    noProducts: "此系列目前还没有商品。",
    view: "查看",
    shop: "前往商店",
    linkUnavailable: "链接不可用",
    footer: "创新超越维度。",
  },
};

function formatPrice(
  value: number | string | null | undefined,
  currency = "INR"
) {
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

function CollectionProductSkeleton() {
  return (
    <article className="product-card skeleton-card" aria-hidden="true">
      <div className="product-image skeleton-shimmer" />

      <div className="product-info">
        <div className="skeleton-line skeleton-title skeleton-shimmer" />

        <div className="skeleton-price-row">
          <div className="skeleton-line skeleton-price skeleton-shimmer" />
          <div className="skeleton-line skeleton-old-price skeleton-shimmer" />
        </div>
      </div>

      <div className="skeleton-shop skeleton-shimmer" />
    </article>
  );
}

function CollectionLoadingSkeleton() {
  return (
    <div
      className="product-grid skeleton-grid"
      role="status"
      aria-label="Loading fashion products"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <CollectionProductSkeleton key={index} />
      ))}
    </div>
  );
}

export default function FashionCollectionListingPage() {
  const { language } = useLanguage();
  const t = COLLECTION_TRANSLATIONS[language];

  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [collection, setCollection] =
    useState<FashionCollection | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCollection = useCallback(async () => {
    if (!slug) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/fashion/collections", {
        method: "GET",
        cache: "no-store",
      });

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(t.loadMessage);
      }

      if (!Array.isArray(data.collections)) {
        throw new Error(t.loadMessage);
      }

      const found = data.collections.find(
        (item) => item.slug === slug
      );

      setCollection(found || null);
    } catch {
      setCollection(null);
      setError(t.loadMessage);
    } finally {
      setLoading(false);
    }
  }, [slug, t.loadMessage]);

  useEffect(() => {
    void loadCollection();
  }, [loadCollection]);

  return (
    <main className="fashion-collection-page">
      <div className="fashion-sticky-header">
        <SiteHeader variant="back" backHref="/fashion" />
      </div>

      <section className="collection-heading">
        <span className="eyebrow">
          {t.eyebrow}
        </span>

        {loading ? (
          <div className="heading-skeleton skeleton-shimmer" aria-hidden="true" />
        ) : collection ? (
          <>
            <h1>{collection.name}</h1>

            {collection.description && (
              <p>{collection.description}</p>
            )}

            <span className="product-count">
              {collection.products.length} {t.products}
            </span>
          </>
        ) : (
          <h1>{t.notFound}</h1>
        )}
      </section>

      <section className="collection-content">
        {loading ? (
          <CollectionLoadingSkeleton />
        ) : error ? (
          <div className="message error" role="alert">
            <p>{error}</p>

            <button
              type="button"
              className="retry-button"
              onClick={() => void loadCollection()}
            >
              {t.retry}
            </button>
          </div>
        ) : !collection ? (
          <div className="message">
            {t.unavailable}

            <Link href="/fashion">
              {t.back}
            </Link>
          </div>
        ) : collection.products.length === 0 ? (
          <div className="message">
            {t.noProducts}
          </div>
        ) : (
          <div className="product-grid">
            {collection.products.map((product, index) => {
              const currency = product.currency || "INR";

              const sellingPrice = formatPrice(
                product.sellingPrice,
                currency
              );

              const originalPrice = formatPrice(
                product.originalPrice,
                currency
              );

              const hasDiscount =
                product.sellingPrice !== null &&
                product.sellingPrice !== undefined &&
                product.originalPrice !== null &&
                product.originalPrice !== undefined &&
                Number(product.originalPrice) >
                  Number(product.sellingPrice);

              return (
                <article
                  className="product-card"
                  key={product.id}
                >
                  <Link
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="product-card-link"
                    aria-label={`${t.view} ${product.name}`}
                  >
                    <div className="product-image">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.imageAlt || product.name}
                          loading={index < 4 ? "eager" : "lazy"}
                          fetchPriority={index < 2 ? "high" : "auto"}
                          decoding="async"
                        />
                      ) : (
                        <div className="image-placeholder">
                          ✦
                        </div>
                      )}
                    </div>

                    <div className="product-info">
                      <h2>{product.name}</h2>

                      {sellingPrice && (
                        <div className="price-area">
                          <span className="selling-price">
                            {sellingPrice}
                          </span>

                          {originalPrice && hasDiscount && (
                            <span className="original-price">
                              {originalPrice}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </Link>

                  {product.shopUrl ? (
                    <a
                      href={`/api/fashion/products/${encodeURIComponent(
                        product.slug
                      )}/go`}
                      className="shop-button"
                      aria-label={`${t.shop}: ${product.name}`}
                    >
                      {t.shop} <span>↗</span>
                    </a>
                  ) : (
                    <span className="shop-button disabled">
                      {t.linkUnavailable}
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="collection-footer">
        <Link href="/">DIMENSION NEXUS</Link>

        <span>{t.footer}</span>
      </footer>

      <style jsx>{`
        .fashion-collection-page {
          min-height: 100vh;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 85% 8%,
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

        .fashion-sticky-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .collection-heading {
          width: min(1250px, 100%);
          margin: 0 auto;
          padding: 42px 20px 30px;
          text-align: center;
        }

        .eyebrow {
          color: var(--cyan);
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 3px;
        }

        .collection-heading h1 {
          margin: 13px 0 8px;
          color: var(--heading-text);
          font-size: clamp(27px, 5vw, 43px);
          font-weight: 900;
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .collection-heading p {
          max-width: 650px;
          margin: 10px auto;
          color: var(--muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .product-count {
          display: inline-block;
          margin-top: 10px;
          color: var(--cyan);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .heading-skeleton {
          width: min(340px, 72%);
          height: 34px;
          margin: 16px auto 8px;
          border-radius: 9px;
        }

        .collection-content {
          width: min(1250px, 100%);
          min-height: 40vh;
          margin: 0 auto;
          padding: 15px 20px 65px;
        }

        .product-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fill,
            minmax(min(100%, 220px), 1fr)
          );
          gap: 20px;
        }

        /* iPhone-style translucent glass product card */
        .product-card {
          position: relative;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 14px;
          background: color-mix(
            in srgb,
            var(--panel) 48%,
            transparent
          );
          -webkit-backdrop-filter: blur(18px) saturate(160%);
          backdrop-filter: blur(18px) saturate(160%);
          transition:
            transform 180ms ease,
            border-color 180ms ease,
            background 180ms ease;
        }

        .product-card:hover {
          transform: translateY(-3px);
          border-color: var(--cyan);
          background: color-mix(
            in srgb,
            var(--panel) 58%,
            transparent
          );
        }

        .product-card-link {
          position: relative;
          z-index: 1;
          display: block;
          color: inherit;
          text-decoration: none;
        }

        .product-image {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .product-image img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 300ms ease;
        }

        .product-card:hover .product-image img {
          transform: scale(1.04);
        }

        .image-placeholder {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          color: var(--cyan);
          font-size: 48px;
        }

        .product-info {
          padding: 13px;
          background: color-mix(
            in srgb,
            var(--panel) 28%,
            transparent
          );
          -webkit-backdrop-filter: blur(14px) saturate(150%);
          backdrop-filter: blur(14px) saturate(150%);
        }

        .product-info h2 {
          min-height: 38px;
          margin: 0;
          color: var(--heading-text);
          font-size: 14px;
          font-weight: 800;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .price-area {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 8px;
        }

        .selling-price {
          color: var(--cyan);
          font-size: 15px;
          font-weight: 900;
        }

        .original-price {
          color: var(--muted);
          font-size: 11px;
          text-decoration: line-through;
        }

        .shop-button {
          position: absolute;
          top: calc((100% - 90px) / 2);
          left: 12px;
          right: 12px;
          z-index: 3;
          transform: translateY(-50%);
          min-height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: rgba(4, 19, 27, 0.88);
          color: #ffffff;
          text-decoration: none;
          text-align: center;
          font-size: 12px;
          font-weight: 900;
          backdrop-filter: blur(7px);
        }

        .shop-button.disabled {
          color: var(--muted);
          border-color: var(--line);
          background: var(--surface-strong);
          cursor: not-allowed;
        }

        .message {
          display: flex;
          min-height: 250px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          color: var(--muted);
          text-align: center;
          line-height: 1.7;
        }

        .message a {
          color: var(--cyan);
          text-decoration: none;
        }

        .message.error {
          color: #ef8585;
        }

        .retry-button {
          min-height: 40px;
          padding: 0 20px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: var(--surface-card);
          color: var(--cyan);
          font-weight: 800;
          cursor: pointer;
        }

        .skeleton-card {
          pointer-events: none;
        }

        .skeleton-shimmer {
          background: linear-gradient(
            100deg,
            var(--panel, #142337) 20%,
            rgba(120, 190, 220, .16) 38%,
            var(--panel, #142337) 56%
          );
          background-size: 200% 100%;
          animation: collection-shimmer 1.7s ease-in-out infinite;
        }

        .skeleton-card .product-image {
          border: 0;
        }

        .skeleton-card .product-info {
          padding: 13px;
        }

        .skeleton-line {
          height: 12px;
          border-radius: 6px;
        }

        .skeleton-title {
          width: 82%;
          height: 14px;
        }

        .skeleton-price-row {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 12px;
        }

        .skeleton-price {
          width: 35%;
          height: 13px;
        }

        .skeleton-old-price {
          width: 23%;
          height: 10px;
        }

        .skeleton-shop {
          position: absolute;
          top: calc((100% - 90px) / 2);
          left: 12px;
          right: 12px;
          z-index: 3;
          height: 40px;
          transform: translateY(-50%);
          border-radius: 8px;
        }

        @keyframes collection-shimmer {
          0% {
            background-position: 100% 0;
          }

          100% {
            background-position: -100% 0;
          }
        }

        .collection-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding: 25px 20px;
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .collection-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
          letter-spacing: 1px;
        }

        @media (max-width: 600px) {
          .collection-heading {
            padding: 32px 15px 22px;
          }

          .collection-content {
            padding: 10px 12px 45px;
          }

          .product-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 11px;
          }

          .product-info {
            padding: 10px;
          }

          .product-info h2 {
            font-size: 12px;
          }

          .selling-price {
            font-size: 13px;
          }

          .shop-button {
            left: 8px;
            right: 8px;
            min-height: 36px;
            font-size: 11px;
          }

          .skeleton-card .product-info {
            padding: 10px;
          }

          .skeleton-shop {
            left: 8px;
            right: 8px;
            height: 36px;
          }

          .collection-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .product-card,
          .product-image img,
          .skeleton-shimmer {
            transition: none;
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
