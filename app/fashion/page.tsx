"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  type: string;
  isFeatured?: boolean;
  isVerified?: boolean;
  logo: {
    fileUrl: string;
    altText: string | null;
  } | null;
  category: {
    name: string;
    slug: string;
  } | null;
  rating?: {
    average: number;
    count: number;
  };
  _count?: {
    views: number;
    wishlists: number;
  };
};

function getActionLabel(type: string) {
  return ["WEBSITE", "WEB_APP", "ONLINE_TOOL"].includes(type)
    ? "GO"
    : "VIEW";
}

function FashionCarousel({
  title,
  subtitle,
  products,
}: {
  title: string;
  subtitle: string;
  products: FashionProduct[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeDot, setActiveDot] = useState(0);

  const updateDot = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) {
      setActiveDot(0);
      return;
    }

    const progress = track.scrollLeft / maxScroll;
    setActiveDot(Math.round(progress * Math.max(products.length - 1, 0)));
  }, [products.length]);

  const move = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;

    const card = track.querySelector<HTMLElement>(".fashion-product-card");
    const distance = card ? card.offsetWidth + 16 : 280;

    track.scrollBy({
      left: direction * distance,
      behavior: "smooth",
    });
  };

  if (products.length === 0) return null;

  return (
    <section className="fashion-collection">
      <div className="fashion-collection-heading">
        <div>
          <span>{subtitle}</span>
          <h2>{title}</h2>
        </div>

        <div className="fashion-carousel-controls">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label={`Previous ${title} products`}
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label={`Next ${title} products`}
          >
            →
          </button>
        </div>
      </div>

      <div
        className="fashion-carousel-track"
        ref={trackRef}
        onScroll={updateDot}
      >
        {products.map((product) => (
          <article className="fashion-product-card" key={product.id}>
            <Link
              href={`/products/${encodeURIComponent(product.slug)}`}
              className="fashion-product-image"
              aria-label={`View ${product.name}`}
            >
              {product.logo?.fileUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.logo.fileUrl}
                  alt={product.logo.altText || product.name}
                  loading="lazy"
                />
              ) : (
                <span className="fashion-product-placeholder">✦</span>
              )}

              {product.isFeatured && (
                <span className="fashion-featured-label">FEATURED</span>
              )}
            </Link>

            <div className="fashion-product-info">
              <span className="fashion-product-category">
                {product.category?.name || "FASHION"}
              </span>

              <h3>{product.name}</h3>

              <p>
                {product.shortDescription ||
                  product.description ||
                  "Discover this fashion product."}
              </p>

              <div className="fashion-product-bottom">
                {product.rating && product.rating.count > 0 ? (
                  <span className="fashion-rating">
                    ★ {product.rating.average.toFixed(1)}
                  </span>
                ) : (
                  <span className="fashion-rating">NEW</span>
                )}

                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="fashion-product-link"
                >
                  {getActionLabel(product.type)} <span>↗</span>
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      {products.length > 1 && (
        <div className="fashion-carousel-dots" aria-label="Carousel position">
          {products.slice(0, Math.min(products.length, 8)).map((product, i) => (
            <button
              type="button"
              key={product.id}
              className={activeDot === i ? "active" : ""}
              onClick={() => {
                const track = trackRef.current;
                const card = track?.querySelectorAll<HTMLElement>(
                  ".fashion-product-card"
                )[i];
                card?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                  inline: "start",
                });
              }}
              aria-label={`Go to product ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function FashionPage() {
  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const touchStart = useRef<number | null>(null);

  const loadProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError(false);

    try {
      const response = await fetch(
        "/api/products?category=fashion&limit=100&sort=popular",
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Fashion products could not be loaded.");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.products)) {
        throw new Error("Invalid fashion products response.");
      }

      setProducts(data.products);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const collections = useMemo(() => {
    const grouped = new Map<string, FashionProduct[]>();

    products.forEach((product) => {
      const name = product.category?.name || "Latest Fashion";
      const current = grouped.get(name) || [];
      current.push(product);
      grouped.set(name, current);
    });

    return Array.from(grouped.entries());
  }, [products]);

  const featured = useMemo(
    () => products.filter((product) => product.isFeatured),
    [products]
  );

  const popular = useMemo(
    () => [...products].sort((a, b) =>
      (b._count?.views || 0) - (a._count?.views || 0)
    ),
    [products]
  );

  return (
    <main
      className="fashion-page"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(event) => {
        const end = event.changedTouches[0]?.clientY;
        if (
          touchStart.current !== null &&
          end !== undefined &&
          end - touchStart.current > 110 &&
          window.scrollY < 5 &&
          !refreshing
        ) {
          void loadProducts(true);
        }
        touchStart.current = null;
      }}
    >
      <header className="fashion-hero">
        <nav className="fashion-topbar">
          <Link href="/" className="fashion-brand">
            DIMENSION <span>NEXUS</span>
          </Link>
          <Link href="/products" className="fashion-all-products">
            ALL PRODUCTS ↗
          </Link>
        </nav>

        <div className="fashion-hero-content">
          <span className="fashion-eyebrow">
            DIMENSION NEXUS / FASHION
          </span>

          <h1>
            Your Style.
            <br />
            <span>Your Dimension.</span>
          </h1>

          <p>
            Explore fashion collections, discover new styles
            and find pieces that express you.
          </p>

          <a href="#fashion-explore" className="fashion-hero-button">
            EXPLORE COLLECTIONS <span>↓</span>
          </a>
        </div>

        <div className="fashion-hero-art" aria-hidden="true">
          <div className="fashion-orbit orbit-one" />
          <div className="fashion-orbit orbit-two" />
          <div className="fashion-orbit orbit-three" />
          <div className="fashion-hero-symbol">✦</div>
          <span>STYLE / EXPRESSION / IDENTITY</span>
        </div>

        <div className="fashion-hero-bottom">
          <span>CURATED FOR YOUR DIMENSION</span>
          <span>01 — FASHION</span>
        </div>
      </header>

      <section className="fashion-main" id="fashion-explore">
        <div className="fashion-page-heading">
          <div>
            <span>DISCOVER YOUR STYLE</span>
            <h2>Fashion Collections</h2>
          </div>

          <button
            type="button"
            className="fashion-refresh"
            onClick={() => void loadProducts(true)}
            disabled={refreshing}
          >
            <span className={refreshing ? "refreshing" : ""}>↻</span>
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="fashion-state" role="status">
            <span className="fashion-loader" />
            Loading collections...
          </div>
        ) : error ? (
          <div className="fashion-state" role="alert">
            <h2>Unable to load collections</h2>
            <p>Please check your connection and try again.</p>
            <button type="button" onClick={() => void loadProducts(true)}>
              TRY AGAIN
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="fashion-empty">
            <span>✦</span>
            <h2>Something New Is Coming</h2>
            <p>
              Fashion collections will appear here when products
              are published in the Fashion category.
            </p>
            <Link href="/products">EXPLORE OTHER PRODUCTS ↗</Link>
          </div>
        ) : (
          <>
            {featured.length > 0 && (
              <FashionCarousel
                title="Featured Styles"
                subtitle="HANDPICKED FOR YOU"
                products={featured}
              />
            )}

            {collections.map(([name, items]) => (
              <FashionCarousel
                key={name}
                title={name}
                subtitle="EXPLORE COLLECTION"
                products={items}
              />
            ))}

            {popular.length > 0 && (
              <FashionCarousel
                title="Popular Right Now"
                subtitle="TRENDING / MOST VIEWED"
                products={popular}
              />
            )}
          </>
        )}
      </section>

      <footer className="fashion-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .fashion-page {
          min-height: 100vh;
          color: #f0fbfa;
          background: #04131b;
          overflow: hidden;
        }

        .fashion-hero {
          position: relative;
          min-height: 590px;
          padding: 0 max(22px, calc((100% - 1200px) / 2));
          overflow: hidden;
          border-bottom: 1px solid rgba(169,220,220,.13);
          background:
            radial-gradient(ellipse at 78% 42%, rgba(14,106,113,.25), transparent 38%),
            linear-gradient(125deg, #092631, #04131b 72%);
        }

        .fashion-topbar {
          position: relative;
          z-index: 3;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 27px 0;
          border-bottom: 1px solid rgba(169,220,220,.12);
        }

        .fashion-brand {
          color: #f0fbfa;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: .12em;
        }

        .fashion-brand span {
          color: #38dff5;
        }

        .fashion-all-products {
          color: #a8c4c7;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .08em;
        }

        .fashion-hero-content {
          position: relative;
          z-index: 2;
          max-width: 580px;
          padding: 95px 0 115px;
        }

        .fashion-eyebrow,
        .fashion-page-heading > div > span,
        .fashion-collection-heading > div > span {
          color: #70d5cb;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .2em;
        }

        .fashion-hero-content h1 {
          margin: 20px 0 17px;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(43px, 7vw, 76px);
          line-height: 1.04;
          letter-spacing: -.065em;
        }

        .fashion-hero-content h1 span {
          color: #38dff5;
        }

        .fashion-hero-content p {
          max-width: 430px;
          color: #a1b9bd;
          font-size: 13px;
          line-height: 1.9;
        }

        .fashion-hero-button {
          display: inline-flex;
          align-items: center;
          gap: 20px;
          margin-top: 23px;
          padding: 14px 18px;
          border: 1px solid rgba(56,223,245,.4);
          border-radius: 6px;
          background: rgba(56,223,245,.09);
          color: #b4f1f1;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: .08em;
        }

        .fashion-hero-art {
          position: absolute;
          top: 100px;
          right: max(5%, calc((100% - 1150px) / 2));
          width: 390px;
          height: 390px;
          display: grid;
          place-items: center;
          opacity: .9;
        }

        .fashion-orbit {
          position: absolute;
          width: 300px;
          height: 300px;
          border: 1px solid rgba(56,223,245,.2);
          border-radius: 50%;
        }

        .orbit-one {
          transform: rotate(25deg) scaleY(.7);
        }

        .orbit-two {
          width: 240px;
          height: 340px;
          border-color: rgba(76,227,160,.2);
          transform: rotate(55deg) scaleY(.75);
        }

        .orbit-three {
          width: 350px;
          height: 210px;
          border-color: rgba(56,223,245,.13);
          transform: rotate(-35deg);
        }

        .fashion-hero-symbol {
          width: 125px;
          height: 125px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.4);
          border-radius: 35px;
          background: linear-gradient(145deg, #124653, #071c27);
          box-shadow: 0 0 75px rgba(56,223,245,.18);
          color: #38dff5;
          font-size: 65px;
        }

        .fashion-hero-art > span {
          position: absolute;
          bottom: 12px;
          color: #75aeb2;
          font-size: 8px;
          letter-spacing: .2em;
        }

        .fashion-hero-bottom {
          position: absolute;
          right: max(22px, calc((100% - 1200px) / 2));
          bottom: 22px;
          left: max(22px, calc((100% - 1200px) / 2));
          display: flex;
          justify-content: space-between;
          color: #70949b;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .15em;
        }

        .fashion-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 65px 22px 90px;
        }

        .fashion-page-heading,
        .fashion-collection-heading {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 18px;
          margin-bottom: 27px;
        }

        .fashion-page-heading h2,
        .fashion-collection-heading h2 {
          margin: 9px 0 0;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.04em;
        }

        .fashion-refresh {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 12px;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 6px;
          background: transparent;
          color: #9fe8e5;
          font-size: 10px;
          cursor: pointer;
        }

        .fashion-refresh:disabled {
          opacity: .6;
        }

        .fashion-refresh span {
          font-size: 17px;
        }

        .refreshing {
          display: inline-block;
          animation: fashion-spin .8s linear infinite;
        }

        @keyframes fashion-spin {
          to { transform: rotate(360deg); }
        }

        .fashion-collection {
          margin-top: 55px;
        }

        .fashion-collection-heading {
          margin-bottom: 20px;
        }

        .fashion-carousel-controls {
          display: flex;
          gap: 8px;
        }

        .fashion-carousel-controls button {
          width: 36px;
          height: 36px;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 50%;
          background: rgba(56,223,245,.06);
          color: #a8edf1;
          font-size: 17px;
          cursor: pointer;
        }

        .fashion-carousel-track {
          display: grid;
          grid-auto-columns: minmax(220px, 1fr);
          grid-auto-flow: column;
          gap: 16px;
          overflow-x: auto;
          padding: 2px 2px 13px;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
          overscroll-behavior-inline: contain;
        }

        .fashion-carousel-track::-webkit-scrollbar {
          display: none;
        }

        .fashion-product-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid rgba(169,220,220,.14);
          border-radius: 12px;
          background: linear-gradient(145deg, #0a2631, #061923);
          scroll-snap-align: start;
        }

        .fashion-product-image {
          position: relative;
          height: 245px;
          display: grid;
          place-items: center;
          overflow: hidden;
          background: #071d27;
        }

        .fashion-product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .35s ease;
        }

        .fashion-product-card:hover .fashion-product-image img {
          transform: scale(1.04);
        }

        .fashion-product-placeholder {
          color: #38dff5;
          font-size: 50px;
        }

        .fashion-featured-label {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 6px 8px;
          border: 1px solid rgba(56,223,245,.35);
          border-radius: 4px;
          background: rgba(4,19,27,.8);
          color: #a8edf1;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .1em;
        }

        .fashion-product-info {
          padding: 16px;
        }

        .fashion-product-category {
          color: #70d5cb;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .13em;
        }

        .fashion-product-info h3 {
          margin: 9px 0 7px;
          color: #f0fbfa;
          font-size: 15px;
        }

        .fashion-product-info p {
          min-height: 36px;
          margin: 0;
          overflow: hidden;
          color: #9bb4b9;
          font-size: 10px;
          line-height: 1.7;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .fashion-product-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 17px;
        }

        .fashion-rating {
          color: #8bded2;
          font-size: 10px;
          font-weight: 800;
        }

        .fashion-product-link {
          display: inline-flex;
          gap: 8px;
          align-items: center;
          color: #8ce8e3;
          font-size: 10px;
          font-weight: 900;
        }

        .fashion-carousel-dots {
          display: flex;
          justify-content: center;
          gap: 7px;
          margin-top: 13px;
        }

        .fashion-carousel-dots button {
          width: 6px;
          height: 6px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: #36535b;
          cursor: pointer;
        }

        .fashion-carousel-dots button.active {
          width: 19px;
          background: #38dff5;
        }

        .fashion-state,
        .fashion-empty {
          padding: 60px 20px;
          border: 1px solid rgba(169,220,220,.14);
          border-radius: 13px;
          background: rgba(10,38,49,.65);
          color: #9bb4b9;
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .fashion-state h2,
        .fashion-empty h2 {
          color: #f0fbfa;
          font-size: 22px;
        }

        .fashion-state button,
        .fashion-empty a {
          display: inline-flex;
          margin-top: 16px;
          padding: 11px 15px;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 6px;
          background: transparent;
          color: #a8edf1;
          font-size: 10px;
          font-weight: 900;
        }

        .fashion-empty > span {
          color: #38dff5;
          font-size: 42px;
        }

        .fashion-loader {
          display: block;
          width: 25px;
          height: 25px;
          margin: 0 auto 15px;
          border: 2px solid rgba(56,223,245,.2);
          border-top-color: #38dff5;
          border-radius: 50%;
          animation: fashion-spin .8s linear infinite;
        }

        .fashion-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 25px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid rgba(169,220,220,.12);
          color: #9bb4b9;
          font-size: 10px;
        }

        .fashion-footer a {
          color: #7ce0ce;
          font-weight: 900;
        }

        @media (max-width: 760px) {
          .fashion-hero {
            min-height: 530px;
          }

          .fashion-hero-content {
            padding: 80px 0 100px;
          }

          .fashion-hero-art {
            top: 140px;
            right: -145px;
            opacity: .35;
          }

          .fashion-carousel-track {
            grid-auto-columns: minmax(210px, 72%);
          }

          .fashion-product-image {
            height: 220px;
          }
        }

        @media (max-width: 480px) {
          .fashion-hero {
            min-height: 510px;
            padding: 0 19px;
          }

          .fashion-topbar {
            padding: 22px 0;
          }

          .fashion-hero-content {
            padding: 78px 0 100px;
          }

          .fashion-hero-content h1 {
            font-size: 43px;
          }

          .fashion-hero-content p {
            max-width: 300px;
            font-size: 12px;
          }

          .fashion-hero-art {
            top: 170px;
            right: -190px;
          }

          .fashion-hero-bottom {
            right: 19px;
            left: 19px;
            font-size: 7px;
          }

          .fashion-main {
            padding: 45px 16px 65px;
          }

          .fashion-collection {
            margin-top: 43px;
          }

          .fashion-carousel-track {
            grid-auto-columns: minmax(205px, 82%);
            gap: 12px;
          }

          .fashion-product-image {
            height: 215px;
          }

          .fashion-footer {
            flex-direction: column;
            padding: 23px 19px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-product-image img,
          .fashion-refresh span {
            animation: none;
            transition: none;
          }

          .fashion-carousel-track {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </main>
  );
}
