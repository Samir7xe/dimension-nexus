
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

import SiteHeader from "@/components/SiteHeader";
import ProductDetailFeatures from "@/components/ProductDetailFeatures";
import FashionProductDetails from "@/components/FashionProductDetails";
import RecentlyViewed from "@/components/RecentlyViewed";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type DescriptionDocument = {
  format: "dimension-nexus-description-v1";
  html?: string;
  css?: string;
  javascript?: string;
};

type MediaRecord = {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
};

type GalleryItem = {
  id: string;
  name: string;
  altText: string | null;
  mediaType: string;
  mimeType: string | null;
  url: string | null;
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

async function getMediaUrl(media: MediaRecord) {
  if (media.storageKey && media.folder === "product-media") {
    return `/api/media/${encodeURIComponent(media.id)}`;
  }

  if (!media.storageKey) {
    return getSafeUrl(media.fileUrl);
  }

  return null;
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

function getDescriptionContent(description: string) {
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

    if (parsed?.format !== "dimension-nexus-description-v1") {
      return fallback;
    }

    return {
      html: typeof parsed.html === "string" ? parsed.html : "",
      css: typeof parsed.css === "string" ? parsed.css : "",
      javascript:
        typeof parsed.javascript === "string"
          ? parsed.javascript
          : "",
    };
  } catch {
    return fallback;
  }
}

/**
 * Admin-created product content stays isolated in a sandboxed iframe.
 * The custom HTML, CSS and JavaScript are not inserted into the
 * Dimension Nexus parent page.
 */
function createSandboxDocument(description: string) {
  const content = getDescriptionContent(description);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy"
content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data: https:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-src 'none';">
<style>
* {
  box-sizing: border-box;
}
html, body {
  width: 100%;
  min-height: 100%;
  margin: 0;
  padding: 0;
}
body {
  padding: 0;
  color: #172033;
  background: #ffffff;
  font-family: Arial, sans-serif;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
img {
  max-width: 100%;
  height: auto;
}
${escapeStyle(content.css)}
</style>
</head>
<body>
${content.html}
<script>
(function () {
  try {
    ${escapeInlineScript(content.javascript)}
  } catch (error) {
    console.error("Product description error:", error);
  }
})();
</script>
</body>
</html>`;
}

function formatPrice(
  value: number | null,
  currency: string
) {
  if (value === null || !Number.isFinite(value)) return null;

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
        select: {
          id: true,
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
    },
  });

  if (!product) notFound();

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

  const discountPercent = getDiscountPercent(
    sellingPrice,
    originalPrice
  );

  const categoryName =
    product.category?.name ||
    getProductTypeLabel(product.type);

  const description =
    product.description ||
    product.shortDescription ||
    "Product information will be updated soon.";

  const [
    logoUrl,
    galleryItems,
    colorGalleryItems,
  ] = await Promise.all([
    product.logo
      ? getMediaUrl(product.logo)
      : Promise.resolve(null),

    Promise.all(
      product.mediaItems.map(
        async (item): Promise<GalleryItem> => ({
          id: item.id,
          name: item.media.name || "Product image",
          altText: item.media.altText,
          mediaType: item.media.mediaType,
          mimeType: item.media.mimeType,
          url:
            item.media.mediaType === "IMAGE"
              ? await getMediaUrl(item.media)
              : null,
        })
      )
    ),

    Promise.all(
      product.fashionColorImages.map(async (item) => ({
        id: item.id,
        mediaId: item.media.id,
        colorName: item.colorName,
        displayOrder: item.displayOrder,
        name:
          item.media.name ||
          item.colorName ||
          "Product image",
        altText: item.media.altText,
        mediaType: item.media.mediaType,
        mimeType: item.media.mimeType,
        url:
          item.media.mediaType === "IMAGE"
            ? await getMediaUrl(item.media)
            : null,
      }))
    ),
  ]);

  const imageGalleryItems = galleryItems.filter(
    (item) =>
      item.mediaType === "IMAGE" &&
      Boolean(item.url)
  );

  const publicColorGalleryItems = colorGalleryItems.filter(
    (item) =>
      item.mediaType === "IMAGE" &&
      Boolean(item.url)
  );

  const descriptionPreview =
    createSandboxDocument(description);

  const actionUrl = getSafeUrl(product.fashionAffiliateUrl);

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
        <>
          <FashionProductDetails
            name={product.name}
            slug={product.slug}
            typeLabel={getProductTypeLabel(product.type)}
            categoryName={categoryName}
            subcategoryName={product.subcategory?.name || null}
            status={actionUrl ? "AVAILABLE" : "COMING SOON"}
            shortDescription={product.shortDescription}
            descriptionPreview={descriptionPreview}
            logoUrl={logoUrl}
            logoAlt={product.logo?.altText || null}
            imageGalleryItems={imageGalleryItems}
            colorGalleryItems={publicColorGalleryItems}
            videoGalleryItems={[]}
            actionUrl={actionUrl}
            actionLabel="Go to Shop"
            comingSoon={!actionUrl}
            sellingPrice={sellingPrice}
            originalPrice={originalPrice}
            currency={currency}
            discountPercent={discountPercent}
          />
        </>
      ) : (
        <>
          {/* The shared Dimension Nexus header is the only
              pre-built page element above the admin-created page. */}
          <SiteHeader variant="back" backHref="/products" />

          <main className="custom-product-page">
            <iframe
              className="custom-product-frame"
              title={`${product.name} product page`}
              srcDoc={descriptionPreview}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="eager"
            />
          </main>

          {/* These features will be compacted in their own component
              updates while keeping their existing functionality. */}
          <section className="product-features-area">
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
          </section>
        </>
      )}

      <style>{`
        .product-details-page {
          min-height: 100vh;
          min-height: 100dvh;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 88% 5%,
              var(--aurora-one),
              transparent 34%
            ),
            radial-gradient(
              ellipse at 8% 55%,
              var(--aurora-two),
              transparent 38%
            ),
            var(--bg);
        }

        .custom-product-page {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          padding: 0;
          overflow: visible;
          background: transparent;
        }

        .custom-product-frame {
          display: block;
          width: 100%;
          min-height: 100vh;
          min-height: 100dvh;
          height: 100vh;
          height: 100dvh;
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: #ffffff;
        }

        .product-features-area {
          width: min(100%, 1050px);
          margin: 0 auto;
          padding: 0 14px 35px;
        }

        @media (max-width: 600px) {
          .product-features-area {
            padding-right: 12px;
            padding-left: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .custom-product-frame {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </div>
  );
}
