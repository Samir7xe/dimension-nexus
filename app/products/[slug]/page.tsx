
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

import SiteHeader from "@/components/SiteHeader";
import ProductDetailFeatures from "@/components/ProductDetailFeatures";
import ProductWishlistButton from "@/components/ProductWishlistButton";
import ProductGalleryViewer from "@/components/ProductGalleryViewer";
import FashionProductDetails from "@/components/FashionProductDetails";
import RecentlyViewed from "@/components/RecentlyViewed";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const STORAGE_BUCKET = "product-media";
const SIGNED_URL_EXPIRES_IN = 60 * 60;

type DescriptionDocument = {
  format: "dimension-nexus-description-v1";
  html?: string;
  css?: string;
  javascript?: string;
};

type MediaRecord = {
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
};

function getProductTypeLabel(type: string) {
  const labels: Record<string, string> = {
    ANDROID_APK: "Android Application",
    PLAY_STORE_APP: "Play Store App",
    WEBSITE: "Website",
    WEB_APP: "Web Application",
    ONLINE_TOOL: "Online Tool",
    DIGITAL_PRODUCT: "Digital Product",
    FASHION: "Fashion",
  };

  return labels[type] || "Digital Product";
}

function getSafeUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function encodeStoragePath(path: string) {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function isValidStorageKey(value: string) {
  return /^(image|video)\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{1,10}$/i.test(
    value
  );
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return { url, key };
}

async function createSignedReadUrl(storageKey: string) {
  if (!isValidStorageKey(storageKey)) {
    return null;
  }

  const config = getSupabaseConfig();

  if (!config) {
    console.error(
      "Supabase Storage environment variables are missing."
    );

    return null;
  }

  const endpoint =
    `${config.url}/storage/v1/object/sign/` +
    `${STORAGE_BUCKET}/${encodeStoragePath(storageKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expiresIn: SIGNED_URL_EXPIRES_IN,
      }),
      cache: "no-store",
    });

    const result = await response.json().catch(() => null);

    if (
      !response.ok ||
      !result ||
      typeof result !== "object"
    ) {
      console.error(
        "Supabase signed read URL request failed:",
        response.status
      );

      return null;
    }

    const signedPath = (
      result as Record<string, unknown>
    ).signedURL;

    if (
      typeof signedPath !== "string" ||
      !signedPath
    ) {
      return null;
    }

    if (/^https?:\/\//i.test(signedPath)) {
      return getSafeUrl(signedPath);
    }

    if (signedPath.startsWith("/storage/v1/")) {
      return `${config.url}${signedPath}`;
    }

    return (
      `${config.url}/storage/v1` +
      `${signedPath.startsWith("/") ? "" : "/"}` +
      signedPath
    );
  } catch (error) {
    console.error(
      "Supabase signed read URL error:",
      error
    );

    return null;
  }
}

async function getMediaUrl(media: MediaRecord) {
  if (
    media.folder === STORAGE_BUCKET &&
    media.storageKey
  ) {
    return createSignedReadUrl(media.storageKey);
  }

  return getSafeUrl(media.fileUrl);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeInlineScript(value: string) {
  return value.replace(/<\/script/gi, "<\\/script");
}

function escapeStyle(value: string) {
  return value.replace(/<\/style/gi, "<\\/style");
}

function createDescriptionPreview(description: string) {
  const fallback = {
    html: escapeHtml(description).replace(/\n/g, "<br />"),
    css: "",
    javascript: "",
  };

  if (!description) return fallback;

  try {
    const parsed = JSON.parse(
      description
    ) as Partial<DescriptionDocument>;

    if (
      parsed?.format !==
      "dimension-nexus-description-v1"
    ) {
      return fallback;
    }

    return {
      html:
        typeof parsed.html === "string"
          ? parsed.html
          : "",

      css:
        typeof parsed.css === "string"
          ? parsed.css
          : "",

      javascript:
        typeof parsed.javascript === "string"
          ? parsed.javascript
          : "",
    };
  } catch {
    return fallback;
  }
}

function createSandboxDocument(description: string) {
  const content = createDescriptionPreview(description);

  const safeCss = escapeStyle(content.css);
  const safeJavascript = escapeInlineScript(
    content.javascript
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy"
content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data: https:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-src 'none';">
<style>
* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
}

body {
  padding: 18px;
  color: #172033;
  background: #ffffff;
  font-family: Arial, sans-serif;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

img, video {
  max-width: 100%;
  height: auto;
}

${safeCss}
</style>
</head>
<body>
${content.html}
<script>
(function () {
  try {
    ${safeJavascript}
  } catch (error) {
    console.error(
      "Product description preview error:",
      error
    );
  }
})();
</script>
</body>
</html>`;
}

function formatPrice(
  value: string | number | null,
  currency: string
) {
  if (value === null || value === undefined) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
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

function getDiscountPercent(
  sellingPrice: number | null,
  originalPrice: number | null
) {
  if (
    sellingPrice === null ||
    originalPrice === null ||
    originalPrice <= sellingPrice ||
    originalPrice <= 0
  ) {
    return null;
  }

  return Math.round(
    ((originalPrice - sellingPrice) / originalPrice) * 100
  );
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: {
      slug,
      publishStatus: "published",
      isVisible: true,

      OR: [
        { sellerId: null },
        {
          seller: {
            is: {
              status: "APPROVED",
              isActive: true,
            },
          },
        },
      ],
    },

    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      shortDescription: true,
      type: true,

      sellingPrice: true,
      originalPrice: true,
      currency: true,

      fashionAffiliateUrl: true,
      websiteUrl: true,
      accessUrl: true,

      category: {
        select: {
          name: true,
          slug: true,
        },
      },

      subcategory: {
        select: {
          name: true,
        },
      },

      logo: {
        select: {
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

        select: {
          id: true,

          media: {
            select: {
              name: true,
              fileUrl: true,
              storageKey: true,
              folder: true,
              altText: true,
              mediaType: true,
              mimeType: true,
            },
          },
        },
      },

      fashionColorImages: {
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],

        select: {
          id: true,
          colorName: true,
          displayOrder: true,

          media: {
            select: {
              id: true,
              name: true,
              fileUrl: true,
              storageKey: true,
              folder: true,
              altText: true,
              mediaType: true,
              mimeType: true,
            },
          },
        },
      },

      downloadConfig: {
        select: {
          mode: true,
          apkUrl: true,
          playStoreUrl: true,
          comingSoonMessage: true,
          isEnabled: true,
        },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const isFashionProduct =
    product.type === "FASHION" ||
    product.category?.slug?.toLowerCase() === "fashion" ||
    product.category?.name?.toLowerCase() === "fashion";

  const sellingPrice =
    product.sellingPrice === null
      ? null
      : Number(product.sellingPrice);

  const originalPrice =
    product.originalPrice === null
      ? null
      : Number(product.originalPrice);

  const currency = product.currency || "INR";

  const formattedSellingPrice = formatPrice(
    sellingPrice,
    currency
  );

  const formattedOriginalPrice = formatPrice(
    originalPrice,
    currency
  );

  const discountPercent = getDiscountPercent(
    sellingPrice,
    originalPrice
  );

  const config = product.downloadConfig;

  const downloadEnabled = Boolean(config?.isEnabled);

  let actionUrl: string | null = null;
  let actionLabel = "";
  let comingSoon = false;

  if (isFashionProduct) {
    actionUrl = getSafeUrl(product.fashionAffiliateUrl);
    actionLabel = "Go to Shop";
  } else if (
    product.type === "ANDROID_APK" &&
    downloadEnabled &&
    config
  ) {
    if (config.mode === "APK") {
      actionUrl = getSafeUrl(config.apkUrl);
      actionLabel = "Download APK";
    }

    if (!actionUrl) {
      comingSoon = true;
      actionLabel =
        config.comingSoonMessage || "Coming Soon";
    }
  } else if (
    product.type === "PLAY_STORE_APP" &&
    downloadEnabled &&
    config
  ) {
    if (config.mode === "PLAY_STORE") {
      actionUrl = getSafeUrl(config.playStoreUrl);
      actionLabel = "Get on Play Store";
    }

    if (!actionUrl) {
      comingSoon = true;
      actionLabel =
        config.comingSoonMessage || "Coming Soon";
    }
  } else {
    actionUrl =
      getSafeUrl(product.websiteUrl) ||
      getSafeUrl(product.accessUrl);

    const labels: Record<string, string> = {
      WEBSITE: "Visit Website",
      WEB_APP: "Open Web App",
      ONLINE_TOOL: "Open Online Tool",
      DIGITAL_PRODUCT: "View Product",
    };

    if (actionUrl) {
      actionLabel = labels[product.type] || "Open Product";
    } else if (downloadEnabled && config) {
      comingSoon = true;
      actionLabel =
        config.comingSoonMessage || "Coming Soon";
    }
  }

  const productStatus = comingSoon
    ? "COMING SOON"
    : actionUrl
      ? "AVAILABLE"
      : "PUBLISHED";

  const description =
    product.description ||
    product.shortDescription ||
    "Product information will be updated soon.";

  const categoryName =
    product.category?.name ||
    getProductTypeLabel(product.type);

  const [
    logoUrl,
    galleryItems,
    colorGalleryItems,
  ] = await Promise.all([
    product.logo
      ? getMediaUrl(product.logo)
      : Promise.resolve(null),

    Promise.all(
      product.mediaItems.map(async (item) => ({
        id: item.id,
        name: item.media.name,
        altText: item.media.altText,
        mediaType: item.media.mediaType,
        mimeType: item.media.mimeType,
        url: await getMediaUrl(item.media),
      }))
    ),

    Promise.all(
      product.fashionColorImages.map(async (item) => ({
        id: item.id,
        mediaId: item.media.id,
        colorName: item.colorName,
        displayOrder: item.displayOrder,
        name: item.media.name,
        altText: item.media.altText,
        mediaType: item.media.mediaType,
        mimeType: item.media.mimeType,
        url: await getMediaUrl(item.media),
      }))
    ),
  ]);

  const imageGalleryItems = galleryItems.filter(
    (item) =>
      item.mediaType === "IMAGE" &&
      Boolean(item.url)
  );

  const videoGalleryItems = galleryItems.filter(
    (item) =>
      item.mediaType === "VIDEO" &&
      Boolean(item.url)
  );

  const publicColorGalleryItems =
    colorGalleryItems.filter(
      (item) =>
        item.mediaType === "IMAGE" &&
        Boolean(item.url)
    );

  const descriptionPreview =
    createSandboxDocument(description);

  return (
    <div className="product-details-page">
      <AnalyticsTracker
        eventName="PRODUCT_VIEW"
        metadata={{
          productId: product.id,
          productSlug: product.slug,
          productType: product.type,
        }}
      />

      {isFashionProduct ? (
        <FashionProductDetails
          name={product.name}
          slug={product.slug}
          typeLabel={getProductTypeLabel(product.type)}
          categoryName={categoryName}
          subcategoryName={product.subcategory?.name || null}
          status={productStatus}
          shortDescription={product.shortDescription}
          descriptionPreview={descriptionPreview}
          logoUrl={logoUrl}
          logoAlt={product.logo?.altText || null}
          imageGalleryItems={imageGalleryItems}
          colorGalleryItems={publicColorGalleryItems}
          videoGalleryItems={videoGalleryItems}
          actionUrl={actionUrl}
          actionLabel={actionLabel}
          comingSoon={comingSoon}
        />
      ) : (
        <>
          <SiteHeader
            variant="back"
            backHref="/products"
          />

          <main className="inner-page">
            <header className="inner-page-header">
              <span className="eyebrow">
                DIMENSION NEXUS / PRODUCT DETAILS
              </span>

              <span className="product-status">
                {productStatus}
              </span>

              <h1>{product.name}</h1>

              <p>
                {categoryName}
                {product.subcategory?.name
                  ? ` / ${product.subcategory.name}`
                  : ""}
              </p>
            </header>

            <section className="product-details-content">
              {logoUrl && (
                <div className="product-details-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl}
                    alt={
                      product.logo?.altText ||
                      `${product.name} logo`
                    }
                  />
                </div>
              )}

              {(formattedSellingPrice ||
                formattedOriginalPrice) && (
                <section
                  className="product-price-section"
                  aria-label="Product price"
                >
                  {formattedSellingPrice && (
                    <div className="product-current-price">
                      {formattedSellingPrice}
                    </div>
                  )}

                  {formattedOriginalPrice &&
                    originalPrice !== null &&
                    sellingPrice !== null &&
                    originalPrice > sellingPrice && (
                      <div className="product-price-comparison">
                        <span className="product-original-price">
                          {formattedOriginalPrice}
                        </span>

                        {discountPercent !== null && (
                          <span className="product-discount">
                            {discountPercent}% OFF
                          </span>
                        )}
                      </div>
                    )}
                </section>
              )}

              <h2>About this product</h2>

              <div className="product-description-preview">
                <iframe
                  title={`${product.name} description`}
                  srcDoc={descriptionPreview}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </div>

              {product.shortDescription &&
                product.description && (
                  <>
                    <h2>Overview</h2>
                    <p>{product.shortDescription}</p>
                  </>
                )}

              {imageGalleryItems.length > 0 && (
                <>
                  <h2>Product Gallery</h2>

                  <ProductGalleryViewer
                    items={imageGalleryItems}
                    productName={product.name}
                  />
                </>
              )}

              {videoGalleryItems.length > 0 && (
                <>
                  <h2>Product Videos</h2>

                  <div className="product-video-gallery">
                    {videoGalleryItems.map((item) => (
                      <div
                        className="product-video-item"
                        key={item.id}
                      >
                        <video
                          src={item.url!}
                          controls
                          playsInline
                          preload="metadata"
                          aria-label={
                            item.altText ||
                            item.name ||
                            `${product.name} video`
                          }
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h2>Product Overview</h2>

              <ul>
                <li>
                  Product type: {getProductTypeLabel(product.type)}
                </li>

                <li>Category: {categoryName}</li>

                {product.subcategory?.name && (
                  <li>
                    Subcategory: {product.subcategory.name}
                  </li>
                )}
              </ul>

              <div className="product-details-actions">
                {(actionUrl || comingSoon) &&
                  (comingSoon ? (
                    <span className="product-action product-action-disabled">
                      {actionLabel}
                    </span>
                  ) : actionUrl ? (
                    <a
                      className="product-action product-action-button"
                      href={actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {actionLabel}
                    </a>
                  ) : null)}

                <ProductWishlistButton
                  slug={product.slug}
                  productName={product.name}
                />

                <a
                  className="product-see-more"
                  href="/products"
                >
                  Back to Products
                </a>
              </div>
            </section>

            <footer className="inner-page-footer">
              <a href="/">DIMENSION NEXUS</a>

              <span>
                Innovating Beyond Dimensions.
              </span>
            </footer>
          </main>

          <ProductDetailFeatures
            slug={product.slug}
            productName={product.name}
            productType={product.type}
          />

          <RecentlyViewed
            currentProduct={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              type: product.type,
              shortDescription: product.shortDescription,
            }}
            title="Recently Viewed Products"
            limit={6}
          />
        </>
      )}

      <style>{`
        .product-details-page {
          min-height: 100vh;
          color: var(--text);
          background: var(--bg);
        }

        .inner-page {
          width: min(100%, 1050px);
          margin: 0 auto;
          padding: 0 18px 55px;
        }

        .inner-page-header {
          position: relative;
          padding: 34px 10px 25px;
          text-align: center;
        }

        .inner-page-header .eyebrow {
          display: block;
          color: var(--cyan);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .18em;
        }

        .inner-page-header h1 {
          margin: 13px 0 8px;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 5vw, 38px);
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .inner-page-header p {
          margin: 0;
          color: var(--muted);
          font-size: 11px;
        }

        .product-status {
          display: inline-flex;
          margin-top: 14px;
          padding: 6px 10px;
          border: 1px solid rgba(76,227,160,.24);
          border-radius: 30px;
          background: rgba(76,227,160,.08);
          color: var(--green);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .08em;
        }

        .product-details-content {
          width: 100%;
          margin: 0 auto;
          padding: clamp(17px, 4vw, 32px);
          border: 1px solid var(--line);
          border-radius: 16px;
          background: var(--panel);
        }

        .product-details-content h2 {
          margin: 25px 0 12px;
          color: var(--text);
          font-size: 17px;
        }

        .product-details-content h2:first-child {
          margin-top: 0;
        }

        .product-details-content p,
        .product-details-content li {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .product-details-content ul {
          padding-left: 20px;
        }

        .product-details-content li {
          margin: 7px 0;
        }

        .product-details-logo {
          display: grid;
          place-items: center;
          width: 76px;
          height: 76px;
          margin: 0 auto 22px;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 18px;
          background: var(--bg-soft);
        }

        .product-details-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .product-price-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          margin: 0 auto 24px;
          padding: 17px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--bg-soft);
          text-align: center;
        }

        .product-current-price {
          color: var(--cyan);
          font-size: clamp(24px, 5vw, 32px);
          font-weight: 900;
          line-height: 1.2;
        }

        .product-price-comparison {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .product-original-price {
          color: var(--muted);
          font-size: 13px;
          text-decoration: line-through;
        }

        .product-discount {
          padding: 5px 9px;
          border: 1px solid rgba(76,227,160,.24);
          border-radius: 20px;
          background: rgba(76,227,160,.08);
          color: var(--green);
          font-size: 10px;
          font-weight: 800;
        }

        .product-description-preview {
          width: 100%;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: #ffffff;
        }

        .product-description-preview iframe {
          display: block;
          width: 100%;
          min-height: 420px;
          border: 0;
          background: #ffffff;
        }

        .product-video-gallery {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(220px, 1fr)
          );
          gap: 12px;
          width: 100%;
        }

        .product-video-item {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: var(--bg-soft);
        }

        .product-video-item video {
          display: block;
          width: 100%;
          max-height: 420px;
          object-fit: contain;
          background: #050f1d;
        }

        .product-details-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 25px;
        }

        .product-action-button {
          min-height: 42px;
          padding: 0 16px;
          border: 1px solid rgba(56,223,245,.4);
          border-radius: 10px;
          background: rgba(56,223,245,.1);
          color: var(--cyan);
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
        }

        .product-see-more {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 0 14px;
          border: 1px solid var(--line);
          border-radius: 10px;
          color: var(--text);
          font-size: 11px;
          text-decoration: none;
        }

        .inner-page-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 25px;
          padding: 18px 4px;
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .inner-page-footer a {
          color: var(--cyan);
          font-weight: 800;
          text-decoration: none;
        }

        @media (max-width: 600px) {
          .inner-page {
            padding: 0 12px 35px;
          }

          .inner-page-header {
            padding: 25px 5px 20px;
          }

          .product-details-content {
            padding: 15px;
            border-radius: 13px;
          }

          .product-description-preview iframe {
            min-height: 360px;
          }

          .product-video-gallery {
            grid-template-columns: 1fr;
          }

          .product-details-actions {
            gap: 8px;
          }

          .inner-page-footer {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}
