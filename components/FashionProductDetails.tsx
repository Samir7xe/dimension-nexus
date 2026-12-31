
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { useLanguage, type SiteLanguage } from "@/components/LanguageProvider";
import FashionShopLoadingOverlay from "@/components/FashionShopLoadingOverlay";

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

type NavigationProduct = {
  id: string;
  slug: string;
  subcategoryId: string | null;
};

type NavigationResponse = {
  success: boolean;
  current: {
    id: string;
    categoryId: string | null;
    subcategoryId: string | null;
  };
  products: NavigationProduct[];
};

type NavigationSession = {
  categoryId: string;
  leftOrder: string[];
  rightOrder: string[];
  visited: string[];
  trail: string[];
  trailIndex: number;
};

function shuffleNavigationItems<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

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
  shortDescription,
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
  const router = useRouter();
  const { language } = useLanguage();

  const ui: Record<
    SiteLanguage,
    {
      like: string;
      liked: string;
      share: string;
      shop: string;
      comingSoon: string;
      seeMore: string;
      seeLess: string;
      likeError: string;
      shareError: string;
      unavailable: string;
    }
  > = {
    EN: {
      like: "Like",
      liked: "Liked",
      share: "Share",
      shop: "Go to Shop",
      comingSoon: "Coming Soon",
      seeMore: "See More",
      seeLess: "See Less",
      likeError: "Unable to like this product.",
      shareError: "Unable to share this product.",
      unavailable: "Shop link unavailable",
    },
    "বাংলা": {
      like: "লাইক",
      liked: "লাইক করা হয়েছে",
      share: "শেয়ার",
      shop: "Go to Shop",
      comingSoon: "শীঘ্রই আসছে",
      seeMore: "আরও দেখুন",
      seeLess: "কম দেখুন",
      likeError: "পণ্যটি লাইক করা যায়নি।",
      shareError: "পণ্যটি শেয়ার করা যায়নি।",
      unavailable: "শপ লিংক পাওয়া যায়নি",
    },
    "हिन्दी": {
      like: "लाइक",
      liked: "लाइक किया गया",
      share: "शेयर",
      shop: "Go to Shop",
      comingSoon: "जल्द आ रहा है",
      seeMore: "और देखें",
      seeLess: "कम देखें",
      likeError: "इस उत्पाद को लाइक नहीं किया जा सका।",
      shareError: "उत्पाद साझा नहीं किया जा सका।",
      unavailable: "शॉप लिंक उपलब्ध नहीं है",
    },
    ES: {
      like: "Me gusta",
      liked: "Te gusta",
      share: "Compartir",
      shop: "Go to Shop",
      comingSoon: "Próximamente",
      seeMore: "Ver más",
      seeLess: "Ver menos",
      likeError: "No se pudo indicar que te gusta este producto.",
      shareError: "No se pudo compartir este producto.",
      unavailable: "Enlace de tienda no disponible",
    },
    FR: {
      like: "J’aime",
      liked: "Aimé",
      share: "Partager",
      shop: "Go to Shop",
      comingSoon: "Bientôt disponible",
      seeMore: "Voir plus",
      seeLess: "Voir moins",
      likeError: "Impossible d’aimer ce produit.",
      shareError: "Impossible de partager ce produit.",
      unavailable: "Lien boutique indisponible",
    },
    AR: {
      like: "إعجاب",
      liked: "تم الإعجاب",
      share: "مشاركة",
      shop: "Go to Shop",
      comingSoon: "قريباً",
      seeMore: "عرض المزيد",
      seeLess: "عرض أقل",
      likeError: "تعذّر الإعجاب بهذا المنتج.",
      shareError: "تعذّرت مشاركة هذا المنتج.",
      unavailable: "رابط المتجر غير متاح",
    },
    "中文": {
      like: "点赞",
      liked: "已点赞",
      share: "分享",
      shop: "Go to Shop",
      comingSoon: "即将推出",
      seeMore: "查看更多",
      seeLess: "收起",
      likeError: "无法点赞此商品。",
      shareError: "无法分享此商品。",
      unavailable: "商店链接不可用",
    },
  };

  const labels = ui[language];

  const formattedSellingPrice =
    sellingPrice !== null && Number.isFinite(sellingPrice)
      ? formatFashionPrice(sellingPrice, currency)
      : null;

  const formattedOriginalPrice =
    originalPrice !== null && Number.isFinite(originalPrice)
      ? formatFashionPrice(originalPrice, currency)
      : null;

  const hasDiscount =
    sellingPrice !== null &&
    originalPrice !== null &&
    originalPrice > sellingPrice;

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
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shopLoading, setShopLoading] = useState(false);

  // Keep the gallery index valid when the product or its images change.
  const previousSlugRef = useRef(slug);

  useEffect(() => {
    if (previousSlugRef.current !== slug) {
      previousSlugRef.current = slug;
      setActiveImage(0);
      setDescriptionExpanded(false);
      setLikeError("");
      setShareMessage("");
      return;
    }

    setActiveImage((current) =>
      images.length === 0 ? 0 : Math.min(current, images.length - 1)
    );
  }, [slug, images.length]);

  // Keep the website Back arrow and mobile Back action consistent.
  const [productOrigin, setProductOrigin] = useState<
    "/fashion" | "/products"
  >("/fashion");

  useEffect(() => {
    let destination: "/fashion" | "/products" = "/fashion";

    try {
      const referrer = document.referrer;
      let cameFromSameWebsite = false;

      if (referrer) {
        try {
          cameFromSameWebsite =
            new URL(referrer).origin === window.location.origin;
        } catch {
          cameFromSameWebsite = false;
        }
      }

      if (cameFromSameWebsite) {
        const origin = sessionStorage.getItem(
          "dimension-nexus-product-origin"
        );

        if (origin === "/products" || origin === "/fashion") {
          destination = origin;
        }
      }
    } catch {
      destination = "/fashion";
    }

    setProductOrigin(destination);

    // Add a same-page history entry for mobile Back handling.
    const currentState = window.history.state;

    if (!currentState?.dimensionNexusProductBack) {
      window.history.pushState(
        {
          ...(currentState ?? {}),
          dimensionNexusProductBack: true,
        },
        "",
        window.location.href
      );
    }

    function handleMobileBack() {
      router.replace(destination);
    }

    window.addEventListener("popstate", handleMobileBack);

    return () => {
      window.removeEventListener("popstate", handleMobileBack);
    };
  }, [router, slug]);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const shopRedirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigationSessionRef = useRef<NavigationSession | null>(null);
  const [navigationReady, setNavigationReady] = useState(false);
  const navigationSessionKey = "dimension-nexus-fashion-navigation-v1";

  const likeEndpoint =
    `/api/fashion/products/${encodeURIComponent(slug)}/like`;

  const goEndpoint =
    `/api/fashion/products/${encodeURIComponent(slug)}/go`;

  const canShop = Boolean(actionUrl) && !comingSoon;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setNavigationReady(false);
    navigationSessionRef.current = null;

    const categoryStorageKey = (categoryId: string) =>
      `${navigationSessionKey}:${categoryId}`;

    const slugCategoryKey = (productSlug: string) =>
      `${navigationSessionKey}:slug:${productSlug}`;

    function readSession(categoryId: string): NavigationSession | null {
      try {
        const saved = sessionStorage.getItem(categoryStorageKey(categoryId));
        if (!saved) return null;

        const parsed = JSON.parse(saved) as Partial<NavigationSession>;

        if (
          parsed.categoryId !== categoryId ||
          !Array.isArray(parsed.leftOrder) ||
          !Array.isArray(parsed.rightOrder) ||
          !Array.isArray(parsed.visited)
        ) {
          return null;
        }

        const trail = Array.isArray(parsed.trail)
          ? parsed.trail.filter(
              (item): item is string => typeof item === "string"
            )
          : [];

        const existingIndex = trail.indexOf(slug);
        const normalizedTrail = trail.length > 0 ? [...trail] : [slug];

        if (
          existingIndex < 0 &&
          normalizedTrail[normalizedTrail.length - 1] !== slug
        ) {
          normalizedTrail.push(slug);
        }

        return {
          categoryId,
          leftOrder: parsed.leftOrder,
          rightOrder: parsed.rightOrder,
          visited: [...new Set([...parsed.visited, slug])],
          trail: normalizedTrail,
          trailIndex:
            existingIndex >= 0 ? existingIndex : normalizedTrail.length - 1,
        };
      } catch {
        return null;
      }
    }

    function saveSession(session: NavigationSession) {
      try {
        sessionStorage.setItem(
          categoryStorageKey(session.categoryId),
          JSON.stringify(session)
        );

        sessionStorage.setItem(slugCategoryKey(slug), session.categoryId);
      } catch {
        // Navigation remains available if session storage is disabled.
      }
    }

    async function loadNavigation() {
      try {
        let cachedCategoryId: string | null = null;

        try {
          cachedCategoryId = sessionStorage.getItem(slugCategoryKey(slug));
        } catch {
          cachedCategoryId = null;
        }

        if (cachedCategoryId) {
          const cachedSession = readSession(cachedCategoryId);

          if (cachedSession) {
            if (cancelled) return;

            navigationSessionRef.current = cachedSession;
            saveSession(cachedSession);
            setNavigationReady(true);
            return;
          }
        }

        const response = await fetch(
          `/api/fashion/products/${encodeURIComponent(slug)}/navigation`,
          {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
          }
        );

        const data: NavigationResponse = await response.json();

        if (cancelled) return;

        if (!response.ok || !data.success || !data.current.categoryId) {
          setNavigationReady(true);
          return;
        }

        const categoryId = data.current.categoryId;

        const sameSubcategory = data.products.filter(
          (item) => item.subcategoryId === data.current.subcategoryId
        );

        const otherSubcategories = data.products.filter(
          (item) => item.subcategoryId !== data.current.subcategoryId
        );

        const leftPriority = [
          ...shuffleNavigationItems(sameSubcategory),
          ...shuffleNavigationItems(otherSubcategories),
        ].map((item) => item.slug);

        const rightPriority = [
          ...shuffleNavigationItems(sameSubcategory),
          ...shuffleNavigationItems(otherSubcategories),
        ].map((item) => item.slug);

        let session = readSession(categoryId);

        if (!session) {
          session = {
            categoryId,
            leftOrder: leftPriority,
            rightOrder: rightPriority,
            visited: [slug],
            trail: [slug],
            trailIndex: 0,
          };
        }

        try {
          sessionStorage.setItem(slugCategoryKey(slug), categoryId);

          for (const product of data.products) {
            sessionStorage.setItem(
              slugCategoryKey(product.slug),
              categoryId
            );
          }
        } catch {
          // The current navigation session still works without this cache.
        }

        if (cancelled) return;

        navigationSessionRef.current = session;
        saveSession(session);
        setNavigationReady(true);
      } catch {
        if (!cancelled && !controller.signal.aborted) {
          setNavigationReady(true);
        }
      }
    }

    void loadNavigation();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadLikes() {
      try {
        const response = await fetch(likeEndpoint, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        const data: LikeResponse = await response.json();

        if (!response.ok || !data.success || cancelled) return;

        setLikeCount(data.count || 0);
        setLiked(Boolean(data.liked));
      } catch {
        // Preserve the current state if the Like API is unavailable.
      }
    }

    void loadLikes();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [likeEndpoint]);

  useEffect(() => {
    return () => {
      if (shopRedirectTimer.current) {
        clearTimeout(shopRedirectTimer.current);
      }
    };
  }, []);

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

  function navigateFashionProduct(direction: "left" | "right") {
    if (!navigationReady) return;

    const session = navigationSessionRef.current;
    if (!session) return;

    if (direction === "right") {
      if (session.trailIndex <= 0) return;

      session.trailIndex -= 1;

      const previousSlug = session.trail[session.trailIndex];

      try {
        sessionStorage.setItem(
          `${navigationSessionKey}:${session.categoryId}`,
          JSON.stringify(session)
        );
      } catch {
        // Continue navigation if session storage is unavailable.
      }

      router.replace(`/products/${encodeURIComponent(previousSlug)}`);
      return;
    }

    if (session.trailIndex < session.trail.length - 1) {
      session.trailIndex += 1;

      const nextTrailSlug = session.trail[session.trailIndex];

      try {
        sessionStorage.setItem(
          `${navigationSessionKey}:${session.categoryId}`,
          JSON.stringify(session)
        );
      } catch {
        // Continue navigation if session storage is unavailable.
      }

      router.replace(`/products/${encodeURIComponent(nextTrailSlug)}`);
      return;
    }

    const nextSlug = session.leftOrder.find(
      (itemSlug) => !session.visited.includes(itemSlug)
    );

    if (!nextSlug) return;

    session.visited = [...new Set([...session.visited, nextSlug])];

    session.trail = [
      ...session.trail.slice(0, session.trailIndex + 1),
      nextSlug,
    ];

    session.trailIndex = session.trail.length - 1;

    try {
      sessionStorage.setItem(
        `${navigationSessionKey}:${session.categoryId}`,
        JSON.stringify(session)
      );

      sessionStorage.setItem(
        `${navigationSessionKey}:slug:${nextSlug}`,
        session.categoryId
      );
    } catch {
      // Continue navigation if session storage is unavailable.
    }

    router.replace(`/products/${encodeURIComponent(nextSlug)}`);
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    touchStartY.current = event.touches[0]?.clientY ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const endX = event.changedTouches[0]?.clientX;
    const endY = event.changedTouches[0]?.clientY;

    if (endX === undefined || endY === undefined) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const deltaX = endX - touchStartX.current;
    const deltaY = endY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY)) return;

    if (deltaX < 0) {
      navigateFashionProduct("left");
    } else {
      navigateFashionProduct("right");
    }
  }

  function handleTouchCancel() {
    touchStartX.current = null;
    touchStartY.current = null;
  }

  function openShop() {
    if (!canShop || shopLoading) return;

    setShopLoading(true);

    shopRedirectTimer.current = setTimeout(() => {
      window.location.assign(goEndpoint);
    }, 180);
  }

  async function shareProduct() {
    setShareMessage("");

    const productUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: name,
          text: name,
          url: productUrl,
        });

        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(productUrl);
        setShareMessage("Link copied");
        return;
      }

      const temporaryInput = document.createElement("textarea");
      temporaryInput.value = productUrl;
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";

      document.body.appendChild(temporaryInput);
      temporaryInput.select();

      const copied = document.execCommand("copy");
      temporaryInput.remove();

      if (!copied) throw new Error(labels.shareError);

      setShareMessage("Link copied");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;

      setShareMessage(labels.shareError);
    }
  }

  return (
    <>
      <FashionShopLoadingOverlay visible={shopLoading} />

      <main className="fashion-product-detail">
        <div className="fashion-detail-header">
          <SiteHeader variant="back" backHref={productOrigin} />
        </div>

        <section className="fashion-detail-main">
          <h1 className="fashion-detail-heading">{name}</h1>

          <div className="fashion-image-area">
            {images.length > 0 ? (
              <div
                className="fashion-main-image"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchCancel}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="fashion-product-image"
                  src={images[activeImage]?.url || images[0].url}
                  alt={images[activeImage]?.alt || name}
                  draggable={false}
                />

                {canShop && (
                  <button
                    type="button"
                    className="fashion-image-shop-link"
                    onClick={openShop}
                    aria-label={labels.shop}
                    disabled={shopLoading}
                  />
                )}

                <div className="fashion-image-shade" />

                {formattedSellingPrice && (
                  <div className="fashion-image-price">
                    <strong>{formattedSellingPrice}</strong>

                    {hasDiscount && formattedOriginalPrice && (
                      <span>{formattedOriginalPrice}</span>
                    )}

                    {hasDiscount &&
                      discountPercent !== null &&
                      discountPercent > 0 && (
                        <small>{discountPercent}% OFF</small>
                      )}
                  </div>
                )}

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

                <div className="fashion-description-overlay">
                  {shortDescription ? (
                    <>
                      <p
                        className={
                          descriptionExpanded
                            ? "fashion-description-text expanded"
                            : "fashion-description-text"
                        }
                      >
                        {shortDescription}
                      </p>

                      <button
                        type="button"
                        className="fashion-see-more"
                        onClick={() =>
                          setDescriptionExpanded((previous) => !previous)
                        }
                        aria-expanded={descriptionExpanded}
                      >
                        {descriptionExpanded ? labels.seeLess : labels.seeMore}
                      </button>
                    </>
                  ) : null}
                </div>

                {images.length > 1 && (
                  <span className="fashion-image-counter">
                    {activeImage + 1} / {images.length}
                  </span>
                )}
              </div>
            ) : (
              <div className="fashion-image-placeholder">
                <span>✦</span>
                <strong>{name}</strong>
                {formattedSellingPrice && <span>{formattedSellingPrice}</span>}
              </div>
            )}
          </div>

          {images.length > 1 && (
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
          )}

          {likeError && (
            <p className="fashion-feedback error" role="alert">
              {likeError}
            </p>
          )}

          {shareMessage && (
            <p className="fashion-feedback" role="status">
              {shareMessage}
            </p>
          )}
        </section>

        <footer className="fashion-detail-footer">
          <div className="fashion-footer-actions">
            <button
              type="button"
              className={`fashion-like-button ${liked ? "liked" : ""}`}
              onClick={() => void toggleLike()}
              disabled={liked || likeLoading}
              aria-label={liked ? labels.liked : labels.like}
              aria-pressed={liked}
            >
              <span className="fashion-action-icon">
                {liked ? "♥" : "♡"}
              </span>
              <span>{liked ? labels.liked : labels.like}</span>
              <small>{likeCount.toLocaleString()}</small>
            </button>

            <button
              type="button"
              className="fashion-share-button"
              onClick={() => void shareProduct()}
            >
              <span className="fashion-action-icon">↗</span>
              <span>{labels.share}</span>
            </button>

            {canShop ? (
              <button
                type="button"
                className="fashion-shop-button"
                onClick={openShop}
                disabled={shopLoading}
              >
                {actionLabel || labels.shop}
                <span>↗</span>
              </button>
            ) : (
              <span className="fashion-shop-disabled">
                {comingSoon ? labels.comingSoon : labels.unavailable}
              </span>
            )}
          </div>
        </footer>
      </main>

      <style>{`
        .fashion-product-detail {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100vh;
          height: 100dvh;
          min-height: 0;
          overflow: hidden;
          background:
            radial-gradient(
              ellipse at 88% 10%,
              var(--aurora-one),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 58%,
              var(--aurora-two),
              transparent 36%
            ),
            var(--bg);
          color: var(--text);
        }

        .fashion-detail-header {
          position: relative;
          z-index: 10;
          flex: 0 0 68px;
          height: 68px;
        }

        .fashion-detail-main {
          box-sizing: border-box;
          display: flex;
          flex: 1 1 auto;
          flex-direction: column;
          width: 100%;
          max-width: 850px;
          min-height: 0;
          margin: 0 auto;
          padding: 7px 14px 8px;
          overflow: hidden;
        }

        .fashion-detail-heading {
          flex: 0 0 auto;
          margin: 0 0 8px;
          color: var(--heading-text);
          font-size: clamp(17px, 4vw, 23px);
          font-weight: 850;
          line-height: 1.25;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .fashion-image-area {
          display: flex;
          flex: 1 1 auto;
          min-height: 0;
          width: 100%;
        }

        .fashion-main-image {
          position: relative;
          display: flex;
          flex: 1 1 auto;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          touch-action: pan-y;
          user-select: none;
        }

        .fashion-product-image {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center center;
          pointer-events: none;
        }

        .fashion-image-shop-link {
          position: absolute;
          z-index: 1;
          inset: 0;
          width: 100%;
          height: 100%;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
        }

        .fashion-image-shop-link:disabled {
          cursor: wait;
        }

        .fashion-image-shade {
          position: absolute;
          z-index: 2;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(
            to bottom,
            transparent 0%,
            transparent 65%,
            rgba(0,0,0,.24) 100%
          );
        }

        .fashion-image-price {
          position: absolute;
          z-index: 3;
          bottom: 48px;
          left: 12px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          max-width: calc(100% - 24px);
          color: #fff;
          text-shadow: 0 2px 7px rgba(0,0,0,.7);
          pointer-events: none;
        }

        .fashion-image-price strong {
          color: var(--cyan);
          font-size: clamp(15px, 4vw, 21px);
          font-weight: 900;
        }

        .fashion-image-price > span {
          color: rgba(255,255,255,.85);
          font-size: 12px;
          text-decoration: line-through;
        }

        .fashion-image-price small {
          padding: 3px 7px;
          border-radius: 20px;
          background: rgba(18,180,128,.9);
          color: #fff;
          font-size: 9px;
          font-weight: 900;
        }

        .fashion-description-overlay {
          position: absolute;
          z-index: 4;
          right: 0;
          bottom: 0;
          left: 0;
          display: flex;
          align-items: flex-end;
          gap: 8px;
          min-height: 42px;
          padding: 12px 12px 12px;
          color: #fff;
          background: linear-gradient(
            to bottom,
            transparent,
            rgba(0,0,0,.82)
          );
        }

        .fashion-description-text {
          flex: 1 1 auto;
          min-width: 0;
          margin: 0;
          display: -webkit-box;
          overflow: hidden;
          color: rgba(255,255,255,.95);
          font-size: 11px;
          line-height: 1.5;
          overflow-wrap: anywhere;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 1;
        }

        .fashion-description-text.expanded {
          display: block;
          max-height: 35dvh;
          overflow-y: auto;
          -webkit-line-clamp: unset;
          scrollbar-width: thin;
        }

        .fashion-see-more {
          flex: 0 0 auto;
          padding: 3px 0;
          border: 0;
          background: transparent;
          color: var(--cyan);
          font-size: 11px;
          font-weight: 850;
          white-space: nowrap;
          cursor: pointer;
        }

        .gallery-arrow {
          position: absolute;
          z-index: 5;
          top: 50%;
          width: 37px;
          height: 37px;
          transform: translateY(-50%);
          border: 1px solid rgba(255,255,255,.3);
          border-radius: 50%;
          background: rgba(0,0,0,.42);
          color: #fff;
          font-size: 27px;
          line-height: 1;
          cursor: pointer;
        }

        .gallery-arrow.previous {
          left: 9px;
        }

        .gallery-arrow.next {
          right: 9px;
        }

        .fashion-image-counter {
          position: absolute;
          z-index: 5;
          top: 12px;
          right: 12px;
          padding: 5px 9px;
          border-radius: 20px;
          background: rgba(0,0,0,.55);
          color: #fff;
          font-size: 10px;
          font-weight: 800;
          pointer-events: none;
        }

        .fashion-image-placeholder {
          display: flex;
          flex: 1 1 auto;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 0;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--panel);
          color: var(--cyan);
          text-align: center;
        }

        .fashion-image-placeholder > span:first-child {
          font-size: 65px;
        }

        .fashion-image-placeholder strong {
          padding: 0 15px;
          color: var(--text);
          font-size: 17px;
        }

        .fashion-gallery-dots {
          display: flex;
          flex: 0 0 15px;
          justify-content: center;
          align-items: center;
          gap: 8px;
          padding-top: 5px;
        }

        .fashion-gallery-dots button {
          width: 6px;
          height: 6px;
          padding: 0;
          border: 0;
          border-radius: 20px;
          background: var(--muted);
          cursor: pointer;
        }

        .fashion-gallery-dots button.active {
          width: 19px;
          background: var(--cyan);
        }

        .fashion-feedback {
          flex: 0 0 auto;
          margin: 3px 0;
          color: var(--cyan);
          font-size: 10px;
          text-align: center;
        }

        .fashion-feedback.error {
          color: #fca5a5;
        }

        .fashion-detail-footer {
          position: relative;
          z-index: 8;
          flex: 0 0 auto;
          padding: 9px 12px max(9px, env(safe-area-inset-bottom));
          border-top: 1px solid var(--line);
          background: var(--surface-strong);
        }

        .fashion-footer-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          width: 100%;
          max-width: 850px;
          margin: 0 auto;
        }

        .fashion-like-button,
        .fashion-share-button {
          display: flex;
          flex: 0 0 auto;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          min-width: 48px;
          min-height: 43px;
          padding: 3px 5px;
          border: 0;
          background: transparent;
          color: var(--text);
          font-size: 9px;
          font-weight: 750;
          cursor: pointer;
        }

        .fashion-action-icon {
          font-size: 19px;
          line-height: 1;
        }

        .fashion-like-button small {
          color: var(--muted);
          font-size: 9px;
        }

        .fashion-like-button.liked {
          color: #fb7185;
        }

        .fashion-like-button:disabled {
          opacity: .85;
          cursor: default;
        }

        .fashion-shop-button,
        .fashion-shop-disabled {
          display: inline-flex;
          flex: 1 1 auto;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-width: 0;
          min-height: 43px;
          padding: 9px 13px;
          border: 1px solid #38dff5;
          border-radius: 9px;
          background: #38dff5;
          color: #04131b;
          font-size: 12px;
          font-weight: 900;
          text-align: center;
          text-decoration: none;
        }

        .fashion-shop-button {
          cursor: pointer;
        }

        .fashion-shop-button:disabled {
          opacity: .75;
          cursor: wait;
        }

        .fashion-shop-disabled {
          border-color: var(--line);
          background: var(--panel);
          color: var(--muted);
        }

        @media (min-width: 700px) {
          .fashion-detail-main {
            padding: 10px 20px;
          }

          .fashion-detail-heading {
            margin-bottom: 10px;
            font-size: 25px;
          }

          .fashion-main-image {
            border-radius: 16px;
          }

          .fashion-detail-footer {
            padding-right: 20px;
            padding-left: 20px;
          }
        }

        @media (max-height: 620px) {
          .fashion-detail-heading {
            margin-bottom: 4px;
            font-size: 16px;
          }

          .fashion-detail-main {
            padding-top: 4px;
            padding-bottom: 4px;
          }

          .fashion-detail-footer {
            padding-top: 5px;
          }

          .fashion-like-button,
          .fashion-share-button,
          .fashion-shop-button,
          .fashion-shop-disabled {
            min-height: 38px;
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
    </>
  );
}
