
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import ShareGetupButton from "./ShareGetupButton";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type MediaImage = {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
  altText: string | null;
};

function getImageUrl(image: MediaImage | null | undefined) {
  if (!image) return null;

  if (image.storageKey && image.folder === "product-media") {
    return `/api/media/${encodeURIComponent(image.id)}`;
  }

  if (!image.storageKey) {
    try {
      const url = new URL(image.fileUrl);

      if (
        (url.protocol === "https:" || url.protocol === "http:") &&
        !url.username &&
        !url.password
      ) {
        return url.toString();
      }
    } catch {
      return null;
    }
  }

  return null;
}

function getSafeShopUrl(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    ) {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function formatPrice(
  value: number | null,
  currency: string
) {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }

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

export default async function FashionGetupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const getup = await prisma.fashionGetup.findFirst({
    where: {
      id,
      isActive: true,
    },
    select: {
      id: true,
      products: {
        orderBy: {
          displayOrder: "asc",
        },
        select: {
          id: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              type: true,
              publishStatus: true,
              isVisible: true,
              sellingPrice: true,
              originalPrice: true,
              currency: true,
              fashionAffiliateUrl: true,
              category: {
                select: {
                  scope: true,
                  isVisible: true,
                },
              },
              logo: {
                select: {
                  id: true,
                  fileUrl: true,
                  storageKey: true,
                  folder: true,
                  altText: true,
                },
              },
              mediaItems: {
                orderBy: {
                  displayOrder: "asc",
                },
                take: 1,
                select: {
                  media: {
                    select: {
                      id: true,
                      fileUrl: true,
                      storageKey: true,
                      folder: true,
                      altText: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!getup) {
    notFound();
  }

  const products = getup.products
    .map((item) => item.product)
    .filter(
      (product) =>
        product.type === "FASHION" &&
        product.publishStatus === "published" &&
        product.isVisible &&
        product.category?.scope === "FASHION" &&
        product.category.isVisible
    )
    .map((product) => {
      const image =
        product.logo || product.mediaItems[0]?.media || null;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: getImageUrl(image),
        imageAlt: image?.altText || product.name,
        sellingPrice:
          product.sellingPrice === null
            ? null
            : Number(product.sellingPrice),
        originalPrice:
          product.originalPrice === null
            ? null
            : Number(product.originalPrice),
        currency: product.currency || "INR",
        shopUrl: getSafeShopUrl(product.fashionAffiliateUrl),
      };
    });

  return (
    <main className="getup-detail-page">
      <div className="getup-detail-header">
        <SiteHeader
          variant="back"
          backHref="/fashion/getups"
        />
      </div>

      <section className="getup-detail-main">
        <header className="getup-detail-heading">
          <div className="getup-detail-heading-content">
            <span>DIMENSION NEXUS / FASHION / GETUP</span>
            <h1>Complete Getup</h1>
            <p>Explore the selected products in this getup.</p>
          </div>

          <ShareGetupButton />
        </header>

        {products.length === 0 ? (
          <div className="getup-detail-empty">
            <span aria-hidden="true">✦</span>
            <h2>Products Currently Unavailable</h2>
            <p>
              The products in this getup are not currently available.
            </p>
          </div>
        ) : (
          <div className="getup-products-grid">
            {products.map((product) => (
              <article
                className="getup-product-card"
                key={product.id}
              >
                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="getup-product-main-link"
                >
                  <div className="getup-product-image">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt={product.imageAlt}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="getup-product-no-image">
                        Image unavailable
                      </div>
                    )}
                  </div>

                  <h2>{product.name}</h2>
                </Link>

                <div className="getup-product-footer">
                  <div className="getup-product-prices">
                    <span className="getup-selling-price">
                      {formatPrice(
                        product.sellingPrice,
                        product.currency
                      ) || "Price unavailable"}
                    </span>

                    {product.originalPrice !== null &&
                      product.sellingPrice !== null &&
                      product.originalPrice > product.sellingPrice && (
                        <span className="getup-original-price">
                          {formatPrice(
                            product.originalPrice,
                            product.currency
                          )}
                        </span>
                      )}
                  </div>

                  {product.shopUrl ? (
                    <a
                      href={product.shopUrl}
                      className="getup-shop-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Go To Shop
                      <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <span className="getup-shop-unavailable">
                      Shop link unavailable
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="getup-detail-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .getup-detail-page {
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

        .getup-detail-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .getup-detail-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 18px 22px 65px;
        }

        .getup-detail-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 20px;
        }

        .getup-detail-heading-content {
          min-width: 0;
        }

        .getup-detail-heading-content > span {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .18em;
        }

        .getup-detail-heading h1 {
          margin: 7px 0 4px;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.04em;
        }

        .getup-detail-heading p {
          margin: 0;
          color: var(--muted);
          font-size: 12px;
        }

        .getup-products-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .getup-product-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
        }

        .getup-product-main-link {
          display: block;
          color: inherit;
          text-decoration: none;
        }

        .getup-product-image {
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .getup-product-image img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .3s ease;
        }

        .getup-product-card:hover .getup-product-image img {
          transform: scale(1.035);
        }

        .getup-product-no-image {
          display: grid;
          width: 100%;
          height: 100%;
          place-items: center;
          color: var(--muted);
          font-size: 11px;
        }

        .getup-product-main-link h2 {
          margin: 0;
          padding: 11px 11px 5px;
          color: var(--text);
          font-size: 13px;
          font-weight: 750;
          line-height: 1.45;
        }

        .getup-product-footer {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 9px;
          padding: 7px 11px 12px;
        }

        .getup-product-prices {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 7px;
        }

        .getup-selling-price {
          color: var(--text);
          font-size: 12px;
          font-weight: 850;
        }

        .getup-original-price {
          color: var(--muted);
          font-size: 10px;
          text-decoration: line-through;
        }

        .getup-shop-link {
          position: relative;
          display: flex;
          min-height: 38px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          overflow: hidden;
          border: 1px solid var(--cyan);
          border-radius: 7px;
          background: rgba(56, 223, 245, .08);
          color: var(--cyan);
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
          transition:
            background .22s ease,
            transform .22s ease,
            box-shadow .22s ease,
            border-color .22s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .getup-shop-link span {
          display: inline-block;
          transition: transform .22s ease;
        }

        .getup-shop-link:hover {
          border-color: var(--cyan);
          background: rgba(56, 223, 245, .17);
          box-shadow: 0 0 14px rgba(56, 223, 245, .2);
          transform: translateY(-2px);
        }

        .getup-shop-link:hover span {
          transform: translate(3px, -3px);
        }

        .getup-shop-link:active {
          background: rgba(56, 223, 245, .24);
          box-shadow: 0 0 8px rgba(56, 223, 245, .16);
          transform: scale(.97);
        }

        .getup-shop-link:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .getup-shop-unavailable {
          color: var(--muted);
          font-size: 10px;
          text-align: center;
        }

        .getup-detail-empty {
          padding: 48px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--surface);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .getup-detail-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .getup-detail-empty h2 {
          color: var(--text);
          font-size: 18px;
        }

        .getup-detail-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .getup-detail-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 600px) {
          .getup-detail-main {
            padding: 13px 12px 50px;
          }

          .getup-detail-heading {
            gap: 9px;
          }

          .getup-detail-heading-content {
            flex: 1;
          }

          .getup-detail-heading-content > span {
            font-size: 8px;
            letter-spacing: .12em;
          }

          .getup-detail-heading h1 {
            font-size: 25px;
          }

          .getup-detail-heading p {
            font-size: 11px;
          }

          .getup-products-grid {
            gap: 8px;
          }

          .getup-product-card {
            border-radius: 8px;
          }

          .getup-product-main-link h2 {
            padding: 9px 8px 4px;
            font-size: 11px;
          }

          .getup-product-footer {
            padding: 6px 8px 9px;
          }

          .getup-detail-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .getup-detail-page *,
          .getup-detail-page *::before,
          .getup-detail-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
