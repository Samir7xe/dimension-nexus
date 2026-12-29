"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import {
  useLanguage,
  type SiteLanguage,
} from "@/components/LanguageProvider";
import { useProductData } from "@/components/ProductDataProvider";
import FashionShopLoadingOverlay from "@/components/FashionShopLoadingOverlay";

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

const FASHION_TRANSLATIONS: Record<
  SiteLanguage,
  Record<string, string>
> = {
  EN: {
    discover: "DISCOVER YOUR STYLE",
    heading: "Fashion Collections",
    loading: "Loading collections...",
    loadError: "Unable to load collections",
    loadMessage:
      "Please check your connection and try again.",
    retry: "Try Again",
    emptyTitle: "Something New Is Coming",
    emptyMessage:
      "Fashion collections will appear here when published by Dimension Nexus.",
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
    loadMessage:
      "আপনার ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    emptyTitle: "নতুন কিছু আসছে",
    emptyMessage:
      "Dimension Nexus-এ প্রকাশিত ফ্যাশন কালেকশন এখানে দেখা যাবে।",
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
    emptyMessage:
      "Dimension Nexus पर प्रकाशित फैशन कलेक्शन यहां दिखाई देंगे।",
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

function FashionCollectionSkeleton() {
  return (
    <section className="fashion-skeleton-collection" aria-hidden="true">
      <div className="fashion-skeleton-heading">
        <span className="fashion-skeleton fashion-skeleton-title" />
        <span className="fashion-skeleton fashion-skeleton-arrow" />
      </div>

      <div className="fashion-skeleton-track">
        {Array.from({ length: 3 }).map((_, index) => (
          <article
            className="fashion-skeleton-card"
            key={index}
          >
            <div className="fashion-skeleton fashion-skeleton-image" />

            <div className="fashion-skeleton-info">
              <span className="fashion-skeleton fashion-skeleton-name" />

              <div className="fashion-skeleton-action-row">
                <div className="fashion-skeleton-price-group">
                  <span className="fashion-skeleton fashion-skeleton-price" />
                  <span className="fashion-skeleton fashion-skeleton-original-price" />
                </div>

                <span className="fashion-skeleton fashion-skeleton-shop" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function FashionLoadingSkeleton({
  loadingText,
}: {
  loadingText: string;
}) {
  return (
    <div
      className="fashion-loading-skeleton"
      role="status"
      aria-label={loadingText}
    >
      <FashionCollectionSkeleton />
      <FashionCollectionSkeleton />
      <span className="fashion-skeleton-sr-only">
        {loadingText}
      </span>
    </div>
  );
}

function FashionCarousel({
  collection,
  t,
}: {
  collection: FashionSection;
  t: Record<string, string>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchResumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const physicalIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTouching, setIsTouching] = useState(false);

  const [orderedProducts] = useState(() => {
    const sourceProducts = collection.products;

    if (sourceProducts.length <= 1) return sourceProducts;

    const randomStart = Math.floor(
      Math.random() * sourceProducts.length
    );

    return [
      ...sourceProducts.slice(randomStart),
      ...sourceProducts.slice(0, randomStart),
    ];
  });

  const [shopLoading, setShopLoading] = useState(false);
  const shopRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const products = orderedProducts;

  function openShop(slug: string) {
    if (shopLoading) return;

    setShopLoading(true);
    shopRedirectTimerRef.current = setTimeout(() => {
      window.location.assign(
        `/api/fashion/products/${encodeURIComponent(slug)}/go`
      );
    }, 180);
  }

  const clearLoopReset = useCallback(() => {
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }
  }, []);

  const getCardPosition = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return null;

    const cards = track.querySelectorAll<HTMLElement>(
      ".fashion-product-card"
    );
    const card = cards[index];
    if (!card) return null;

    return (
      card.offsetLeft -
      (track.clientWidth - card.offsetWidth) / 2
    );
  }, []);

  const scrollToProduct = useCallback(
    (index: number, smooth = true) => {
      const track = trackRef.current;
      if (!track || products.length === 0) return;

      clearLoopReset();

      const physicalIndex = products.length + index;
      const position = getCardPosition(physicalIndex);
      if (position === null) return;

      physicalIndexRef.current = physicalIndex;
      track.scrollTo({
        left: position,
        behavior: smooth ? "smooth" : "auto",
      });

      setActiveIndex(index);
    },
    [clearLoopReset, getCardPosition, products.length]
  );

  useLayoutEffect(() => {
    const track = trackRef.current;
    const startIndex = products.length > 1 ? products.length : 0;
    const position = getCardPosition(startIndex);

    if (!track || position === null) return;

    const previousScrollBehavior = track.style.scrollBehavior;
    const previousScrollSnapType = track.style.scrollSnapType;

    physicalIndexRef.current = startIndex;

    track.style.scrollBehavior = "auto";
    track.style.scrollSnapType = "none";
    track.scrollLeft = position;

    const frame = window.requestAnimationFrame(() => {
      track.style.scrollSnapType = previousScrollSnapType;
      track.style.scrollBehavior = previousScrollBehavior;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [products, getCardPosition]);

  // Pause only this category's autoplay while the user is touching it.
  const handleTouchStart = useCallback(() => {
    if (touchResumeTimeoutRef.current) {
      clearTimeout(touchResumeTimeoutRef.current);
      touchResumeTimeoutRef.current = null;
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsTouching(true);
  }, []);

  // Resume this category's autoplay 500ms after touch ends.
  const handleTouchEnd = useCallback(() => {
    if (touchResumeTimeoutRef.current) {
      clearTimeout(touchResumeTimeoutRef.current);
    }

    touchResumeTimeoutRef.current = setTimeout(() => {
      setIsTouching(false);
      touchResumeTimeoutRef.current = null;
    }, 5);
  }, []);

  useEffect(() => {
    if (products.length <= 1 || isTouching) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return;

    timerRef.current = setInterval(() => {
      const nextPhysicalIndex = physicalIndexRef.current + 1;
      const nextPosition = getCardPosition(nextPhysicalIndex);
      const track = trackRef.current;

      if (!track || nextPosition === null) return;

      physicalIndexRef.current = nextPhysicalIndex;
      setActiveIndex(nextPhysicalIndex % products.length);

      track.scrollTo({
        left: nextPosition,
        behavior: "smooth",
      });
    }, 2800);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [products, getCardPosition, isTouching]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let scrollTimeout: ReturnType<typeof setTimeout>;

    function handleScroll() {
      clearTimeout(scrollTimeout);

      scrollTimeout = setTimeout(() => {
        const currentTrack = trackRef.current;
        if (!currentTrack || products.length === 0) return;

        const cards = Array.from(
          currentTrack.querySelectorAll<HTMLElement>(
            ".fashion-product-card"
          )
        );

        if (!cards.length) return;

        const trackCenter =
          currentTrack.scrollLeft + currentTrack.clientWidth / 2;

        let closestIndex = 0;
        let closestDistance = Infinity;

        cards.forEach((card, index) => {
          const center =
            card.offsetLeft + card.offsetWidth / 2;
          const distance = Math.abs(center - trackCenter);

          if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = index;
          }
        });

        setActiveIndex(closestIndex % products.length);

        if (products.length > 1 && closestIndex >= products.length * 2) {
          const equivalentIndex = closestIndex - products.length;

          clearLoopReset();

          resetTimeoutRef.current = setTimeout(() => {
            const currentPosition = getCardPosition(equivalentIndex);
            const activeTrack = trackRef.current;

            if (activeTrack && currentPosition !== null) {
              const previousScrollBehavior =
                activeTrack.style.scrollBehavior;
              const previousScrollSnapType =
                activeTrack.style.scrollSnapType;

              physicalIndexRef.current = equivalentIndex;

              activeTrack.style.scrollBehavior = "auto";
              activeTrack.style.scrollSnapType = "none";

              activeTrack.scrollLeft = currentPosition;

              window.requestAnimationFrame(() => {
                activeTrack.style.scrollSnapType =
                  previousScrollSnapType;
                activeTrack.style.scrollBehavior =
                  previousScrollBehavior;
              });
            }

            resetTimeoutRef.current = null;
          }, 90);
        } else {
          physicalIndexRef.current = closestIndex;
        }
      }, 80);
    }

    track.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      track.removeEventListener("scroll", handleScroll);
      clearTimeout(scrollTimeout);
      clearLoopReset();
    };
  }, [products.length, clearLoopReset, getCardPosition]);

  useEffect(() => {
    return () => {
      clearLoopReset();

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (touchResumeTimeoutRef.current) {
        clearTimeout(touchResumeTimeoutRef.current);
        touchResumeTimeoutRef.current = null;
      }

      if (shopRedirectTimerRef.current) {
        clearTimeout(shopRedirectTimerRef.current);
        shopRedirectTimerRef.current = null;
      }
    };
  }, [clearLoopReset]);

  if (!products.length) return null;

  const displayProducts =
    products.length > 1
      ? [...products, ...products, ...products]
      : products;

    const visibleDotCount = Math.min(5, products.length);

  const dotStartIndex = Math.min(
    Math.max(activeIndex - 2, 0),
    products.length - visibleDotCount
  );

  const visibleDotProducts = products.slice(
    dotStartIndex,
    dotStartIndex + visibleDotCount
  );
  
  return (
    <>
      <FashionShopLoadingOverlay visible={shopLoading} />

      <section
        className="fashion-collection"
        id={`fashion-category-${collection.slug}`}
      >
        <Link
          href="/products"
          className="fashion-collection-heading"
          aria-label={`${t.viewAll} ${collection.name}`}
        >
          <h2>{collection.name}</h2>

          <span
            className="fashion-category-arrow"
            aria-hidden="true"
          >
            ‹
          </span>
        </Link>

        <div className="fashion-carousel-shell">
          <div
            className="fashion-carousel-track"
            ref={trackRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >
            {displayProducts.map((product, index) => {
              const copyIndex = Math.floor(index / products.length);
              const isLoopClone =
                products.length > 1 && copyIndex !== 1;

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
                  key={`${product.id}-loop-${copyIndex}`}
                  aria-hidden={isLoopClone || undefined}
                >
                  <Link
                    href={productHref}
                    className="fashion-product-image-link"
                    aria-label={`${t.view} ${product.name}`}
                    tabIndex={isLoopClone ? -1 : undefined}
                    onClick={() => {
                      try {
                        sessionStorage.setItem(
                          "dimension-nexus-product-origin",
                          "/fashion"
                        );
                      } catch {
                        // Keep product navigation working if storage is unavailable.
                      }
                    }}
                  >
                    <span className="fashion-product-media">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.imageAlt || product.name}
                          loading={
                            copyIndex === 1 &&
                            index >= products.length &&
                            index < products.length + 3
                              ? "eager"
                              : "lazy"
                          }
                          fetchPriority={
                            copyIndex === 1 && index === products.length
                              ? "high"
                              : "auto"
                          }
                          decoding="async"
                        />
                      ) : (
                        <span className="fashion-image-placeholder">
                          ✦
                        </span>
                      )}
                    </span>
                  </Link>

                  <div className="fashion-product-info">
                    <Link
                      href={productHref}
                      className="fashion-product-name"
                      tabIndex={isLoopClone ? -1 : undefined}
                      onClick={() => {
                        try {
                          sessionStorage.setItem(
                            "dimension-nexus-product-origin",
                            "/fashion"
                          );
                        } catch {
                          // Keep product navigation working if storage is unavailable.
                        }
                      }}
                    >
                      {product.name}
                    </Link>

                    <div className="fashion-product-action-row">
                      <div className="fashion-price-row">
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
                      </div>

                      {product.shopUrl ? (
                        <button
                          type="button"
                          className="fashion-shop-button"
                          onClick={() => openShop(product.slug)}
                          disabled={shopLoading}
                          aria-label={`${t.shop}: ${product.name}`}
                          tabIndex={isLoopClone ? -1 : undefined}
                        >
                          {t.shop}
                          <span aria-hidden="true">↗</span>
                        </button>
                      ) : (
                        <span
                          className="fashion-shop-button disabled"
                          aria-disabled="true"
                        >
                          {t.shopUnavailable}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

                {products.length > 1 && (
          <div className="fashion-carousel-controls">
            <div
              className="fashion-carousel-dots"
              aria-label="Product slider navigation"
            >
              {visibleDotProducts.map((product, index) => {
                const productIndex = dotStartIndex + index;
                const isActive = activeIndex === productIndex;

                return (
                  <button
                    type="button"
                    key={product.id}
                    className={isActive ? "active" : ""}
                    onClick={() => scrollToProduct(productIndex)}
                    aria-label={`${t.showProduct} ${productIndex + 1}`}
                    aria-current={isActive ? "true" : undefined}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default function FashionPage() {
  const { language } = useLanguage();
  const t = FASHION_TRANSLATIONS[language];

  const {
    fashionData,
    fashionReady,
    fashionError,
    refreshAll,
  } = useProductData();

  const collections = (
    Array.isArray(fashionData?.categories)
      ? fashionData.categories
      : []
  ) as unknown as FashionSection[];

  const loading = !fashionReady && !fashionError;
  const error = fashionError && !fashionReady;

  const visibleCollections = collections
    .filter(
      (section) =>
        Array.isArray(section.products) &&
        section.products.length > 0
    )
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const retryLoading = useCallback(() => {
    void refreshAll();
  }, [refreshAll]);

  return (
    <main className="fashion-page">
      <div className="fashion-sticky-header">
        <SiteHeader variant="back" backHref="/" />
      </div>

      <section className="fashion-main">
                <Link
  href="/fashion/getups"
  prefetch={true}
  className="all-getups-link"
>
          All Getup sets is Here <span aria-hidden="true">→</span>
        </Link>

        <header className="fashion-page-heading">
          <span className="fashion-eyebrow">
            {t.discover}
          </span>
          <h1>{t.heading}</h1>
        </header>
        
        {loading ? (
          <FashionLoadingSkeleton loadingText={t.loading} />
        ) : error ? (
          <div className="fashion-state" role="alert">
            <h2>{t.loadError}</h2>
            <p>{t.loadMessage}</p>

            <button
              type="button"
              onClick={retryLoading}
            >
              {t.retry}
            </button>
          </div>
        ) : visibleCollections.length === 0 ? (
          <div className="fashion-empty">
            <span>✦</span>
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyMessage}</p>
          </div>
        ) : (
          visibleCollections.map((collection) => (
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

        .fashion-sticky-header :global(.site-header-back) {
          width: 40px !important;
          height: 40px !important;
          border: 1px solid var(--line) !important;
          border-radius: 50% !important;
          background: var(--panel);
          color: var(--text) !important;
          font-size: 25px !important;
          font-weight: 400;
          text-decoration: none;
          transition:
            background .2s ease,
            border-color .2s ease;
        }

        .fashion-sticky-header :global(.site-header-back:hover) {
          background: rgba(56, 223, 245, .1);
          border-color: var(--cyan) !important;
        }

        .fashion-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 12px 22px 55px;
        }

        .fashion-page-heading {
          margin: 0 0 19px;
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
        
        .fashion-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .19em;
        }

        .fashion-page-heading h1 {
          margin: 5px 0 0;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.045em;
        }

        .fashion-collection {
          margin-top: 24px;
          scroll-margin-top: 85px;
        }

        .fashion-collection-heading {
          width: 100%;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 12px;
          padding: 0 0 10px;
          border: 0;
          border-bottom: 2px solid var(--line);
          background: transparent;
          color: inherit;
          text-decoration: none;
          cursor: pointer;
        }

        .fashion-collection-heading h2 {
          min-width: 0;
          margin: 0;
          color: var(--text);
          font-size: 17px;
          font-weight: 850;
          transition: color .2s ease;
        }

        .fashion-collection-heading:hover h2 {
          color: var(--cyan);
        }

        .fashion-category-arrow {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border: 1px solid var(--line);
          border-radius: 50%;
          background: var(--panel);
          color: var(--cyan);
          font-size: 27px;
          font-weight: 400;
          line-height: 1;
          transition:
            background .2s ease,
            border-color .2s ease,
            transform .2s ease;
        }

        .fashion-collection-heading:hover
        .fashion-category-arrow {
          background: rgba(56, 223, 245, .1);
          border-color: var(--cyan);
          transform: translateX(-2px);
        }

        .fashion-carousel-shell {
          width: 100%;
          overflow: hidden;
        }

        .fashion-carousel-track {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          overflow-x: auto;
          padding: 2px max(2px, calc((100% - 350px) / 2)) 8px;
          scroll-snap-type: x mandatory;
          scroll-behavior: smooth;
          scrollbar-width: none;
          overscroll-behavior-inline: contain;
        }

        .fashion-carousel-track::-webkit-scrollbar {
          display: none;
        }

        .fashion-product-card {
          box-sizing: border-box;
          position: relative;
          flex: 0 0 350px;
          width: 350px;
          height: auto;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: transparent;
          scroll-snap-align: center;
        }

        .fashion-product-image-link {
          display: block;
          width: 100%;
          height: 265px;
          overflow: hidden;
          color: inherit;
          text-decoration: none;
          background: var(--bg-soft);
        }

        .fashion-product-media {
          width: 100%;
          height: 100%;
          display: grid;
          place-items: center;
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
          transform: scale(1.025);
        }

        .fashion-image-placeholder {
          color: var(--cyan);
          font-size: 48px;
        }

         .fashion-product-info {
          box-sizing: border-box;
          width: 100%;
          min-height: 0;
          height: auto;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 7px;
          padding: 9px 13px 11px;
          overflow: visible;
          background: transparent;
        }

        .fashion-product-name {
          display: block;
          width: 100%;
          flex-shrink: 0;
          overflow: hidden;
          color: var(--text);
          font-size: 13px;
          font-weight: 800;
          line-height: 19px;
          text-decoration: none;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .fashion-product-action-row {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .fashion-price-row {
          min-width: 0;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 5px;
        }

        .fashion-selling-price {
          color: var(--cyan);
          font-size: 13px;
          font-weight: 900;
          white-space: nowrap;
        }

        .fashion-original-price {
          color: var(--muted);
          font-size: 10px;
          text-decoration: line-through;
          white-space: nowrap;
        }

        .fashion-price-unavailable {
          color: var(--muted);
          font-size: 10px;
        }

        .fashion-shop-button {
          min-height: 38px;
          min-width: 148px;
          box-sizing: border-box;
          flex-shrink: 0;
          padding: 8px 15px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid var(--cyan);
          border-radius: 8px;
          background: var(--bg-soft);
          color: var(--text);
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
          white-space: nowrap;
          cursor: pointer;
          font-family: inherit;
          transition:
            border-color .2s ease,
            color .2s ease,
            background .2s ease;
        }

        .fashion-shop-button:disabled {
          opacity: .75;
          cursor: wait;
        }

        .fashion-shop-button:hover:not(:disabled) {
          border-color: var(--cyan);
          background: rgba(56, 223, 245, .08);
          color: var(--cyan);
        }

        .fashion-shop-button.disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .fashion-carousel-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-top: 10px;
        }

        .fashion-carousel-dots {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        .fashion-carousel-dots button {
          width: 6px;
          height: 6px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: var(--line);
          cursor: pointer;
          transition:
            width .2s ease,
            background .2s ease;
        }

        .fashion-carousel-dots button.active {
          width: 19px;
          background: var(--cyan);
        }

        .fashion-state,
        .fashion-empty {
          padding: 38px 18px;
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

        /* Fashion page content skeletons */
        .fashion-loading-skeleton {
          width: 100%;
          overflow: hidden;
        }

        .fashion-skeleton-collection {
          margin-top: 24px;
        }

        .fashion-skeleton-heading {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 12px;
          padding-bottom: 10px;
          border-bottom: 2px solid var(--line);
        }

        .fashion-skeleton {
          position: relative;
          display: block;
          overflow: hidden;
          border-radius: 7px;
          background: var(--bg-soft);
          isolation: isolate;
        }

        .fashion-skeleton::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(120, 190, 210, .13),
            transparent
          );
          animation: fashion-skeleton-shimmer 1.5s ease-in-out infinite;
        }

        .fashion-skeleton-title {
          width: min(210px, 55%);
          height: 19px;
          border-radius: 5px;
        }

        .fashion-skeleton-arrow {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border-radius: 50%;
        }

        .fashion-skeleton-track {
          display: flex;
          gap: 14px;
          overflow: hidden;
          padding: 2px max(2px, calc((100% - 350px) / 2)) 8px;
        }

        .fashion-skeleton-card {
          box-sizing: border-box;
          flex: 0 0 350px;
          width: 350px;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: transparent;
        }

        .fashion-skeleton-image {
          width: 100%;
          height: 265px;
          border-radius: 0;
        }

        .fashion-skeleton-info {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 9px 13px 11px;
        }

        .fashion-skeleton-name {
          width: 68%;
          height: 15px;
        }

        .fashion-skeleton-action-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .fashion-skeleton-price-group {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .fashion-skeleton-price {
          width: 65px;
          height: 13px;
        }

        .fashion-skeleton-original-price {
          width: 42px;
          height: 9px;
        }

        .fashion-skeleton-shop {
          width: 148px;
          height: 38px;
          flex-shrink: 0;
          border-radius: 8px;
        }

        .fashion-skeleton-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        @keyframes fashion-skeleton-shimmer {
          100% {
            transform: translateX(100%);
          }
        }

        .fashion-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 20px max(22px, calc((100% - 1200px) / 2));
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
            padding: 9px 15px 40px;
          }

          .fashion-page-heading {
            margin-bottom: 15px;
          }

          .fashion-collection {
            margin-top: 19px;
          }

          .fashion-carousel-track {
            padding-right: 0;
            padding-left: 0;
          }

          .fashion-product-card {
            flex-basis: min(350px, calc(100vw - 30px));
            width: min(350px, calc(100vw - 30px));
          }

          .fashion-product-info {
            padding: 9px 11px 10px;
          }

          .fashion-product-action-row {
            gap: 6px;
          }

          .fashion-shop-button {
            min-width: 148px;
            min-height: 38px;
            padding-right: 13px;
            padding-left: 13px;
          }

          .fashion-skeleton-collection {
            margin-top: 19px;
          }

          .fashion-skeleton-track {
            padding-right: 0;
            padding-left: 0;
          }

          .fashion-skeleton-card {
            flex-basis: min(350px, calc(100vw - 30px));
            width: min(350px, calc(100vw - 30px));
          }

          .fashion-skeleton-info {
            padding: 9px 11px 10px;
          }

          .fashion-skeleton-action-row {
            gap: 6px;
          }

          .fashion-skeleton-shop {
            width: 148px;
            height: 38px;
          }

          .fashion-footer {
            flex-direction: column;
            padding: 20px 16px;
          }
        }

        @media (max-width: 350px) {
          .fashion-product-action-row {
            gap: 5px;
          }

          .fashion-shop-button {
            min-width: 128px;
            padding-right: 9px;
            padding-left: 9px;
            font-size: 10px;
          }

          .fashion-selling-price {
            font-size: 12px;
          }

          .fashion-original-price {
            font-size: 9px;
          }

          .fashion-skeleton-action-row {
            gap: 5px;
          }

          .fashion-skeleton-shop {
            width: 128px;
          }

          .fashion-skeleton-price {
            width: 55px;
          }

          .fashion-skeleton-original-price {
            width: 35px;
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
