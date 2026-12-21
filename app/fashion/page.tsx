
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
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

type FashionSection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  products: FashionProduct[];
};

type FashionApiResponse = {
  success: boolean;
  collections?: FashionSection[];
  categories?: FashionSection[];
  products?: FashionProduct[];
};

const FASHION_TRANSLATIONS: Record<SiteLanguage, Record<string, string>> = {
  EN: {
    discover: "DISCOVER YOUR STYLE",
    heading: "Fashion Collections",
    loading: "Loading collections...",
    loadError: "Unable to load collections",
    loadMessage: "Please check your connection and try again.",
    retry: "Try Again",
    emptyTitle: "Something New Is Coming",
    emptyMessage: "Fashion collections will appear here when published by Dimension Nexus.",
    viewAll: "View all",
    view: "View",
    shop: "Go to Shop",
    shopUnavailable: "Shop link unavailable",
    priceUnavailable: "Price unavailable",
    showProduct: "Show product",
    footer: "Innovating Beyond Dimensions.",
  },
  "বাংলা": {
    discover: "আপনার স্টাইল আবিষ্কার করুন",
    heading: "ফ্যাশন কালেকশন",
    loading: "কালেকশন লোড হচ্ছে...",
    loadError: "কালেকশন লোড করা যায়নি",
    loadMessage: "আপনার ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    emptyTitle: "নতুন কিছু আসছে",
    emptyMessage: "Dimension Nexus-এ প্রকাশিত ফ্যাশন কালেকশন এখানে দেখা যাবে।",
    viewAll: "সব দেখুন",
    view: "দেখুন",
    shop: "শপে যান",
    shopUnavailable: "শপ লিংক পাওয়া যায়নি",
    priceUnavailable: "দাম পাওয়া যায়নি",
    showProduct: "পণ্য দেখুন",
    footer: "মাত্রার সীমানা পেরিয়ে উদ্ভাবন।",
  },
  "हिन्दी": {
    discover: "अपनी शैली खोजें",
    heading: "फैशन कलेक्शन",
    loading: "कलेक्शन लोड हो रहे हैं...",
    loadError: "कलेक्शन लोड नहीं हो सके",
    loadMessage: "कृपया अपना कनेक्शन जांचें और फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
    emptyTitle: "कुछ नया आने वाला है",
    emptyMessage: "Dimension Nexus पर प्रकाशित फैशन कलेक्शन यहां दिखाई देंगे।",
    viewAll: "सभी देखें",
    view: "देखें",
    shop: "शॉप पर जाएं",
    shopUnavailable: "शॉप लिंक उपलब्ध नहीं",
    priceUnavailable: "कीमत उपलब्ध नहीं",
    showProduct: "उत्पाद देखें",
    footer: "आयामों से आगे नवाचार।",
  },
  ES: {
    discover: "DESCUBRE TU ESTILO",
    heading: "Colecciones de moda",
    loading: "Cargando colecciones...",
    loadError: "No se pudieron cargar las colecciones",
    loadMessage: "Comprueba tu conexión e inténtalo de nuevo.",
    retry: "Reintentar",
    emptyTitle: "Algo nuevo está por llegar",
    emptyMessage: "Las colecciones publicadas aparecerán aquí.",
    viewAll: "Ver todo",
    view: "Ver",
    shop: "Ir a la tienda",
    shopUnavailable: "Enlace de tienda no disponible",
    priceUnavailable: "Precio no disponible",
    showProduct: "Ver producto",
    footer: "Innovando más allá de las dimensiones.",
  },
  FR: {
    discover: "DÉCOUVREZ VOTRE STYLE",
    heading: "Collections de mode",
    loading: "Chargement des collections...",
    loadError: "Impossible de charger les collections",
    loadMessage: "Vérifiez votre connexion et réessayez.",
    retry: "Réessayer",
    emptyTitle: "Une nouveauté arrive",
    emptyMessage: "Les collections publiées apparaîtront ici.",
    viewAll: "Tout voir",
    view: "Voir",
    shop: "Voir la boutique",
    shopUnavailable: "Lien de boutique indisponible",
    priceUnavailable: "Prix indisponible",
    showProduct: "Voir le produit",
    footer: "Innover au-delà des dimensions.",
  },
  AR: {
    discover: "اكتشف أسلوبك",
    heading: "مجموعات الأزياء",
    loading: "جارٍ تحميل المجموعات...",
    loadError: "تعذر تحميل المجموعات",
    loadMessage: "يرجى التحقق من الاتصال والمحاولة مرة أخرى.",
    retry: "حاول مرة أخرى",
    emptyTitle: "شيء جديد قادم",
    emptyMessage: "ستظهر مجموعات الأزياء المنشورة هنا.",
    viewAll: "عرض الكل",
    view: "عرض",
    shop: "انتقل إلى المتجر",
    shopUnavailable: "رابط المتجر غير متاح",
    priceUnavailable: "السعر غير متاح",
    showProduct: "عرض المنتج",
    footer: "الابتكار بلا حدود.",
  },
  "中文": {
    discover: "发现你的风格",
    heading: "时尚系列",
    loading: "正在加载系列...",
    loadError: "无法加载系列",
    loadMessage: "请检查网络连接后重试。",
    retry: "重试",
    emptyTitle: "即将推出新内容",
    emptyMessage: "已发布的时尚系列将在此显示。",
    viewAll: "查看全部",
    view: "查看",
    shop: "前往商店",
    shopUnavailable: "商店链接不可用",
    priceUnavailable: "价格不可用",
    showProduct: "查看商品",
    footer: "创新超越维度。",
  },
};

function trackFashionShopClick(slug: string) {
  void fetch(
    `/api/fashion/products/${encodeURIComponent(slug)}/go`,
    {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
    }
  ).catch(() => {
    // Analytics must not block the affiliate destination.
  });
}

function formatPrice(
  value: number | string | null | undefined,
  currency = "INR"
) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) return null;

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

function FashionCarousel({
  collection,
  t,
}: {
  collection: FashionSection;
  t: Record<string, string>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const products = collection.products;

  const updateActiveIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(".fashion-product-card")
    );

    if (!cards.length) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
      const center = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(center - trackCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActiveIndex(closestIndex);
  }, []);

  function scrollToProduct(index: number) {
    const track = trackRef.current;
    if (!track) return;

    const card = track.querySelectorAll<HTMLElement>(
      ".fashion-product-card"
    )[index];

    card?.scrollIntoView({
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "auto"
        : "smooth",
      block: "nearest",
      inline: "center",
    });
  }

  if (!products.length) return null;

  return (
    <section
      className="fashion-collection"
      id={`fashion-category-${collection.slug}`}
    >
      <div className="fashion-collection-heading">
        <h2>{collection.name}</h2>

        <Link
          href={`/fashion/collections/${encodeURIComponent(collection.slug)}`}
          className="fashion-category-arrow"
          aria-label={`${t.viewAll} ${collection.name}`}
        >
          →
        </Link>
      </div>

      <div
        className="fashion-carousel-track"
        ref={trackRef}
        onScroll={updateActiveIndex}
      >
        {products.map((product) => {
          const sellingPrice = formatPrice(
            product.sellingPrice,
            product.currency
          );

          const originalPrice = formatPrice(
            product.originalPrice,
            product.currency
          );

          const productHref = `/products/${encodeURIComponent(
            product.slug
          )}`;

          return (
            <article
              className="fashion-product-card"
              key={product.id}
            >
              <Link
                href={productHref}
                className="fashion-product-card-link"
                aria-label={`${t.view} ${product.name}`}
              >
                <span className="fashion-product-media">
                  {product.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.image}
                      alt={product.imageAlt || product.name}
                      loading="lazy"
                    />
                  ) : (
                    <span className="fashion-image-placeholder">
                      ✦
                    </span>
                  )}
                </span>

                <span className="fashion-product-info">
                  <span className="fashion-product-name">
                    {product.name}
                  </span>

                  <span className="fashion-price-row">
                    {sellingPrice ? (
                      <span className="fashion-selling-price">
                        {sellingPrice}
                      </span>
                    ) : (
                      <span className="fashion-price-unavailable">
                        {t.priceUnavailable}
                      </span>
                    )}

                    {originalPrice && (
                      <span className="fashion-original-price">
                        {originalPrice}
                      </span>
                    )}
                  </span>
                </span>
              </Link>

              {product.shopUrl ? (
                <a
                  href={product.shopUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="fashion-shop-overlay"
                  onClick={() =>
                    trackFashionShopClick(product.slug)
                  }
                  aria-label={`${t.shop}: ${product.name}`}
                >
                  {t.shop} <span>↗</span>
                </a>
              ) : (
                <span
                  className="fashion-shop-overlay disabled"
                  aria-disabled="true"
                >
                  {t.shopUnavailable}
                </span>
              )}
            </article>
          );
        })}
      </div>

      {products.length > 1 && (
        <div className="fashion-carousel-dots">
          {products.map((product, index) => (
            <button
              type="button"
              key={product.id}
              className={activeIndex === index ? "active" : ""}
              onClick={() => scrollToProduct(index)}
              aria-label={`${t.showProduct} ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function FashionPage() {
  const { language } = useLanguage();
  const t = FASHION_TRANSLATIONS[language];

  const [collections, setCollections] = useState<FashionSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const response = await fetch("/api/fashion/collections", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Fashion collections could not be loaded.");
      }

      const data: FashionApiResponse = await response.json();

      if (!data.success) {
        throw new Error("Invalid collections response.");
      }

      // Category sections are preferred when returned by the API.
      // Existing collection data remains the fallback for compatibility.
      const sections = Array.isArray(data.categories)
        ? data.categories
        : Array.isArray(data.collections)
          ? data.collections
          : [];

      setCollections(
        sections
          .filter(
            (section) =>
              Array.isArray(section.products) &&
              section.products.length > 0
          )
          .sort((a, b) => a.displayOrder - b.displayOrder)
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  return (
    <main className="fashion-page">
      <div className="fashion-sticky-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="fashion-main">
        <header className="fashion-page-heading">
          <span className="fashion-eyebrow">{t.discover}</span>
          <h1>{t.heading}</h1>
        </header>

        {loading ? (
          <div className="fashion-state" role="status">
            <span className="fashion-loader" />
            {t.loading}
          </div>
        ) : error ? (
          <div className="fashion-state" role="alert">
            <h2>{t.loadError}</h2>
            <p>{t.loadMessage}</p>

            <button
              type="button"
              onClick={() => void loadCollections()}
            >
              {t.retry}
            </button>
          </div>
        ) : collections.length === 0 ? (
          <div className="fashion-empty">
            <span>✦</span>
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyMessage}</p>
          </div>
        ) : (
          collections.map((collection) => (
            <FashionCarousel
              key={collection.id}
              collection={collection}
              t={t}
            />
          ))
        )}
      </section>

      <footer className="fashion-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>{t.footer}</span>
      </footer>

      <style>{`
        .fashion-page {
          min-height: 100vh;
          color: var(--text);
          background: var(--bg);
        }

        .fashion-sticky-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .fashion-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 32px 22px 75px;
        }

        .fashion-page-heading {
          margin-bottom: 35px;
        }

        .fashion-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .fashion-page-heading h1 {
          margin: 9px 0 0;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.045em;
        }

        .fashion-collection {
          margin-top: 38px;
          scroll-margin-top: 90px;
        }

        .fashion-collection-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 17px;
          padding-bottom: 13px;
          border-bottom: 2px solid var(--line);
        }

        .fashion-collection-heading h2 {
          margin: 0;
          color: var(--text);
          font-size: 17px;
          font-weight: 850;
        }

        .fashion-category-arrow {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border: 1px solid var(--line);
          border-radius: 50%;
          background: var(--panel);
          color: var(--cyan);
          font-size: 22px;
          text-decoration: none;
          transition:
            background .2s ease,
            transform .2s ease;
        }

        .fashion-category-arrow:hover {
          background: rgba(56,223,245,.1);
          transform: translateX(2px);
        }

        .fashion-carousel-track {
          display: grid;
          grid-auto-columns: minmax(205px, 245px);
          grid-auto-flow: column;
          gap: 14px;
          overflow-x: auto;
          padding: 2px 2px 12px;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
          overscroll-behavior-inline: contain;
        }

        .fashion-carousel-track::-webkit-scrollbar {
          display: none;
        }

        .fashion-product-card {
          position: relative;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          scroll-snap-align: start;
        }

        .fashion-product-card-link {
          position: relative;
          z-index: 1;
          display: block;
          color: inherit;
          text-decoration: none;
        }

        .fashion-product-media {
          position: relative;
          display: grid;
          place-items: center;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .fashion-product-media img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .fashion-product-card:hover
        .fashion-product-media img {
          transform: scale(1.035);
        }

        .fashion-image-placeholder {
          color: var(--cyan);
          font-size: 48px;
        }

        .fashion-shop-overlay {
          position: absolute;
          top: calc((100% - 64px) / 2);
          right: 10px;
          left: 10px;
          z-index: 3;
          transform: translateY(-50%);
          min-height: 39px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid rgba(76,227,160,.45);
          border-radius: 8px;
          background: rgba(4,19,27,.88);
          color: #a5f1d0;
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
          backdrop-filter: blur(8px);
        }

        .fashion-shop-overlay.disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .fashion-product-info {
          display: block;
          box-sizing: border-box;
          height: 64px;
          overflow: hidden;
          padding: 10px 12px;
        }

        .fashion-product-name {
          display: block;
          min-height: 21px;
          overflow: hidden;
          color: var(--text);
          font-size: 13px;
          font-weight: 800;
          line-height: 1.5;
          text-decoration: none;
          text-overflow: ellipsis;
        }

        .fashion-price-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 7px;
        }

        .fashion-selling-price {
          color: var(--cyan);
          font-size: 13px;
          font-weight: 900;
        }

        .fashion-original-price {
          color: var(--muted);
          font-size: 10px;
          text-decoration: line-through;
        }

        .fashion-price-unavailable {
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-carousel-dots {
          display: flex;
          justify-content: center;
          gap: 7px;
          margin-top: 12px;
        }

        .fashion-carousel-dots button {
          width: 6px;
          height: 6px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: var(--line);
          cursor: pointer;
        }

        .fashion-carousel-dots button.active {
          width: 19px;
          background: var(--cyan);
        }

        .fashion-state,
        .fashion-empty {
          padding: 50px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .fashion-state h2,
        .fashion-empty h2 {
          color: var(--text);
          font-size: 19px;
        }

        .fashion-state button {
          margin-top: 12px;
          padding: 10px 16px;
          border: 1px solid var(--line);
          border-radius: 8px;
          background: var(--panel);
          color: var(--cyan);
          cursor: pointer;
        }

        .fashion-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .fashion-loader {
          display: block;
          width: 24px;
          height: 24px;
          margin: 0 auto 14px;
          border: 2px solid var(--line);
          border-top-color: var(--cyan);
          border-radius: 50%;
          animation: fashion-spin .8s linear infinite;
        }

        @keyframes fashion-spin {
          to { transform: rotate(360deg); }
        }

        .fashion-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 600px) {
          .fashion-main {
            padding: 25px 15px 55px;
          }

          .fashion-page-heading {
            margin-bottom: 27px;
          }

          .fashion-carousel-track {
            grid-auto-columns: minmax(205px, 78%);
            gap: 12px;
          }

          .fashion-collection {
            margin-top: 31px;
          }

          .fashion-footer {
            flex-direction: column;
            padding: 22px 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-page *,
          .fashion-page *::before,
          .fashion-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
