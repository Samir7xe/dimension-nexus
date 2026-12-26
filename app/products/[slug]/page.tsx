
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

import SiteHeader from "@/components/SiteHeader";
import ProductDetailFeatures from "@/components/ProductDetailFeatures";
import FashionProductDetails from "@/components/FashionProductDetails";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import CustomProductFrame from "@/components/CustomProductFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SITE_URL = "https://dimension-nexus.vercel.app";

function getPlainText(value: string | null | undefined) {
  if (!value) return "";

  let source = value;

  try {
    const parsed: unknown = JSON.parse(value);

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "format" in parsed &&
      parsed.format === "dimension-nexus-description-v1"
    ) {
      source =
        "html" in parsed && typeof parsed.html === "string"
          ? parsed.html
          : "";
    }
  } catch {
    // Keep ordinary text/HTML descriptions unchanged.
  }

  return source
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&#039;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ").trim();
}

function getMetaDescription(...values: Array<string | null | undefined>) {
  const source = values.map(getPlainText).find(Boolean) || "";
  if (!source) return "Discover this fashion product at DIMENSION NEXUS.";
  return source.length <= 160 ? source : source.slice(0, 157).trimEnd() + "...";
}

function getProductKeywords(name: string, categoryName: string | null | undefined, subcategoryName: string | null | undefined, storedKeywords: string | null | undefined) {
  const keywords = [...(storedKeywords ? storedKeywords.split(",") : []), name, categoryName, subcategoryName, "fashion", "DIMENSION NEXUS"];
  return [...new Set(keywords.map((keyword) => keyword?.trim()).filter((keyword): keyword is string => Boolean(keyword)))].join(", ");
}

function getGeneralProductKeywords(
  name: string,
  type: string,
  categoryName: string | null | undefined,
  subcategoryName: string | null | undefined,
  storedKeywords: string | null | undefined
) {
  const keywords = [
    ...(storedKeywords ? storedKeywords.split(",") : []),
    name,
    getProductTypeLabel(type),
    categoryName,
    subcategoryName,
    "DIMENSION NEXUS",
    "Digital Products",
  ];

  return [...new Set(
    keywords
      .map((keyword) => keyword?.trim())
      .filter((keyword): keyword is string => Boolean(keyword))
  )].join(", ");
}

function getGeneralMetaDescription(
  ...values: Array<string | null | undefined>
) {
  const source = values.map(getPlainText).find(Boolean) || "";
  if (!source) {
    return "Discover digital products, applications, websites and online tools at DIMENSION NEXUS.";
  }

  return source.length <= 160
    ? source
    : source.slice(0, 157).trimEnd() + "...";
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, publishStatus: "published", isVisible: true },
    select: {
      name: true, slug: true, type: true, description: true, shortDescription: true,
      seoTitle: true, seoDescription: true, seoKeywords: true, canonicalUrl: true,
      category: { select: { name: true, slug: true } },
      subcategory: { select: { name: true } },
      logo: { select: { id: true, fileUrl: true, storageKey: true, folder: true } },
    },
  });

  if (!product) return { title: "Product not found | DIMENSION NEXUS", robots: { index: false, follow: false } };

  const isFashion = product.type === "FASHION" || product.category?.slug?.toLowerCase() === "fashion" || product.category?.name?.toLowerCase() === "fashion";

  if (isFashion) {
    const title = product.seoTitle?.trim() || product.name + " | DIMENSION NEXUS";
    const description = getMetaDescription(product.seoDescription, product.description, product.shortDescription);
    const canonicalUrl = getSafeUrl(product.canonicalUrl) || SITE_URL + "/products/" + encodeURIComponent(product.slug);
    const imagePath = product.logo ? await getMediaUrl(product.logo) : null;
    const imageUrl = imagePath ? new URL(imagePath, SITE_URL).toString() : undefined;
    const keywords = getProductKeywords(product.name, product.category?.name, product.subcategory?.name, product.seoKeywords);

    return {
      title, description, keywords,
      alternates: { canonical: canonicalUrl },
      robots: { index: true, follow: true },
      openGraph: { type: "website", url: canonicalUrl, title, description, siteName: "DIMENSION NEXUS", ...(imageUrl ? { images: [{ url: imageUrl }] } : {}) },
      twitter: { card: imageUrl ? "summary_large_image" : "summary", title, description, ...(imageUrl ? { images: [imageUrl] } : {}) },
    };
  }

  const title = product.seoTitle?.trim()
    || `${product.name} | ${getProductTypeLabel(product.type)} | DIMENSION NEXUS`;

  const description = getGeneralMetaDescription(
    product.seoDescription,
    product.description,
    product.shortDescription
  );

  const canonicalUrl = getSafeUrl(product.canonicalUrl)
    || SITE_URL + "/products/" + encodeURIComponent(product.slug);

  const imagePath = product.logo ? await getMediaUrl(product.logo) : null;
  const imageUrl = imagePath ? new URL(imagePath, SITE_URL).toString() : undefined;

  const keywords = getGeneralProductKeywords(
    product.name,
    product.type,
    product.category?.name,
    product.subcategory?.name,
    product.seoKeywords
  );

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title,
      description,
      siteName: "DIMENSION NEXUS",
      ...(imageUrl ? { images: [{ url: imageUrl }] } : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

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

type PublicAction = {
  label: string;
  url: string | null;
  comingSoon: string | null;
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
 * Custom HTML, CSS and JavaScript are not inserted into the parent page.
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

function getPublicAction(product: {
  type: string;
  websiteUrl: string | null;
  accessUrl: string | null;
  configuration: unknown;
  downloadConfig: {
    mode: string;
    isEnabled: boolean;
    apkUrl: string | null;
    playStoreUrl: string | null;
    comingSoonMessage: string | null;
  } | null;
}): PublicAction | null {
  const config = product.downloadConfig;

  const configuration =
    product.configuration &&
    typeof product.configuration === "object" &&
    !Array.isArray(product.configuration)
      ? (product.configuration as Record<string, unknown>)
      : {};

  const customActionLabel =
    typeof configuration.customActionLabel === "string"
      ? configuration.customActionLabel.trim().slice(0, 15)
      : "";

  if (product.type === "ANDROID_APK") {
    return {
      label: "View APK Versions",
      url: null,
      comingSoon: null,
    };
  }

  if (product.type === "PLAY_STORE_APP") {
    if (
      config?.isEnabled &&
      config.mode === "PLAY_STORE"
    ) {
      return {
        label: "Get on Google Play",
        url: getSafeUrl(config.playStoreUrl),
        comingSoon: null,
      };
    }

    if (
      config?.mode === "COMING_SOON" &&
      config.isEnabled
    ) {
      return {
        label: "Coming Soon",
        url: null,
        comingSoon:
          config.comingSoonMessage || "This application is coming soon.",
      };
    }

    return null;
  }

  if (product.type === "WEBSITE") {
    return {
      label: customActionLabel || "Visit Website",
      url: getSafeUrl(product.websiteUrl),
      comingSoon: null,
    };
  }

  if (product.type === "WEB_APP") {
    return {
      label: "Open App",
      url: getSafeUrl(product.accessUrl),
      comingSoon: null,
    };
  }

  if (product.type === "ONLINE_TOOL") {
    return {
      label: "Open Tool",
      url: getSafeUrl(product.accessUrl),
      comingSoon: null,
    };
  }

  if (product.type === "DIGITAL_PRODUCT") {
    return {
      label: "Access Product",
      url: getSafeUrl(product.accessUrl),
      comingSoon: null,
    };
  }

  return null;
}

function ProductActionPanel({
  action,
  packageName,
  productType,
}: {
  action: PublicAction | null;
  packageName: string | null;
  productType: string;
}) {
  if (!action && !packageName) return null;

  return (
    <section
      className="public-product-action"
      aria-label="Product access"
    >
      {packageName && productType === "ANDROID_APK" && (
        <div className="public-package-info">
          <span>PACKAGE NAME</span>
          <code>{packageName}</code>
        </div>
      )}

      {action?.url && (
        <a
          className="public-action-button"
          href={action.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {action.label}
          <span aria-hidden="true">↗</span>
        </a>
      )}

      {action?.label === "View APK Versions" && (
        <a
          className="public-action-button"
          href="#product-features"
        >
          {action.label}
          <span aria-hidden="true">↓</span>
        </a>
      )}

      {action?.comingSoon && (
        <div className="public-coming-soon" role="status">
          <strong>{action.label}</strong>
          <p>{action.comingSoon}</p>
        </div>
      )}

      {action && !action.url && !action.comingSoon &&
        action.label !== "View APK Versions" && (
          <p className="public-action-unavailable">
            Product access is not available at the moment.
          </p>
        )}
    </section>
  );
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // First query: load only the shared product data.
  // Large description and digital download configuration are excluded.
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
      shortDescription: true,
      type: true,
      packageName: true,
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

  // Fashion description is fetched separately for backend SEO only.
  const fashionSeoData = isFashionProduct
    ? await prisma.product.findUnique({
        where: { slug },
        select: { description: true, seoDescription: true, canonicalUrl: true },
      })
    : null;

  // Digital configuration and SEO data are fetched only for non-fashion products.
  const additionalProductData = isFashionProduct
    ? null
    : await prisma.product.findUnique({
        where: {
          slug,
        },
        select: {
          description: true,
          seoTitle: true,
          seoDescription: true,
          seoKeywords: true,
          canonicalUrl: true,
          configuration: true,
          downloadConfig: {
            select: {
              mode: true,
              isEnabled: true,
              apkUrl: true,
              playStoreUrl: true,
              comingSoonMessage: true,
            },
          },
        },
      });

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
    additionalProductData?.description ||
    product.shortDescription ||
    "Product information will be updated soon.";

  const [logoUrl, galleryItems, colorGalleryItems] = await Promise.all([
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

  // Avoid parsing and building an iframe document for fashion products.
  const descriptionPreview = isFashionProduct
    ? ""
    : createSandboxDocument(description);

  const productImageUrl = logoUrl
    ? new URL(logoUrl, SITE_URL).toString()
    : imageGalleryItems[0]?.url
      ? new URL(imageGalleryItems[0].url, SITE_URL).toString()
      : undefined;

  const fashionStructuredData = isFashionProduct
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: getMetaDescription(fashionSeoData?.seoDescription, fashionSeoData?.description, product.shortDescription),
        url: getSafeUrl(fashionSeoData?.canonicalUrl) || SITE_URL + "/products/" + encodeURIComponent(product.slug),
        category: categoryName,
        ...(productImageUrl ? { image: [productImageUrl] } : {}),
        ...(sellingPrice !== null ? { offers: { "@type": "Offer", price: sellingPrice.toFixed(2), priceCurrency: currency, url: getSafeUrl(product.fashionAffiliateUrl) || SITE_URL + "/products/" + encodeURIComponent(product.slug) } } : {}),
      }
    : null;

  const nonFashionCanonicalUrl =
    getSafeUrl(additionalProductData?.canonicalUrl) ||
    SITE_URL + "/products/" + encodeURIComponent(product.slug);

  const nonFashionDescription = getGeneralMetaDescription(
    additionalProductData?.seoDescription,
    additionalProductData?.description,
    product.shortDescription
  );

  const isSoftwareProduct = [
    "ANDROID_APK",
    "PLAY_STORE_APP",
    "WEB_APP",
    "ONLINE_TOOL",
  ].includes(product.type);

  const softwareCategory: Record<string, string> = {
    ANDROID_APK: "MobileApplication",
    PLAY_STORE_APP: "MobileApplication",
    WEB_APP: "WebApplication",
    ONLINE_TOOL: "UtilitiesApplication",
  };

  const nonFashionStructuredData = !isFashionProduct
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Product",
            "@id": nonFashionCanonicalUrl + "#product",
            name: product.name,
            description: nonFashionDescription,
            url: nonFashionCanonicalUrl,
            category: categoryName,
            ...(productImageUrl ? { image: [productImageUrl] } : {}),
            additionalProperty: [
              {
                "@type": "PropertyValue",
                name: "Product Type",
                value: getProductTypeLabel(product.type),
              },
              ...(product.subcategory?.name
                ? [{
                    "@type": "PropertyValue",
                    name: "Subcategory",
                    value: product.subcategory.name,
                  }]
                : []),
            ],
            ...(sellingPrice !== null
              ? {
                  offers: {
                    "@type": "Offer",
                    price: sellingPrice.toFixed(2),
                    priceCurrency: currency,
                    availability: "https://schema.org/InStock",
                    url: nonFashionCanonicalUrl,
                  },
                }
              : {}),
          },
          ...(isSoftwareProduct
            ? [{
                "@type": "SoftwareApplication",
                "@id": nonFashionCanonicalUrl + "#software",
                name: product.name,
                description: nonFashionDescription,
                url: nonFashionCanonicalUrl,
                applicationCategory:
                  softwareCategory[product.type] || "Application",
                operatingSystem:
                  product.type === "ANDROID_APK" ||
                  product.type === "PLAY_STORE_APP"
                    ? "Android"
                    : "Web",
                ...(productImageUrl ? { image: productImageUrl } : {}),
                ...(sellingPrice !== null
                  ? {
                      offers: {
                        "@type": "Offer",
                        price: sellingPrice.toFixed(2),
                        priceCurrency: currency,
                        url: nonFashionCanonicalUrl,
                      },
                    }
                  : {}),
              }]
            : []),
        ],
      }
    : null;

  const actionUrl = getSafeUrl(product.fashionAffiliateUrl);

  const publicAction = isFashionProduct
    ? null
    : getPublicAction({
        type: product.type,
        websiteUrl: product.websiteUrl,
        accessUrl: product.accessUrl,
        configuration: additionalProductData?.configuration ?? null,
        downloadConfig: additionalProductData?.downloadConfig ?? null,
      });

  return (
    <div className="product-details-page">
      {fashionStructuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(fashionStructuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}

      {nonFashionStructuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(nonFashionStructuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}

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
      ) : (
        <>
          <SiteHeader variant="back" backHref="/products" />

          <main className="custom-product-page">
            <CustomProductFrame
              title={`${product.name} product page`}
              srcDoc={descriptionPreview}
            />

            <ProductActionPanel
              action={publicAction}
              packageName={product.packageName}
              productType={product.type}
            />
          </main>

          <section
            id="product-features"
            className="product-features-area"
          >
            <ProductDetailFeatures
              slug={product.slug}
              productName={product.name}
              productType={product.type}
              currentProduct={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                type: product.type,
                shortDescription: product.shortDescription,
              }}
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

        .public-product-action {
          box-sizing: border-box;
          width: 100%;
          max-width: 760px;
          margin: 0 auto;
          padding: 22px 16px;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 13px;
        }

        .public-package-info {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 12px 14px;
          border: 1px solid var(--line);
          border-radius: 10px;
          background: var(--panel);
        }

        .public-package-info span {
          color: var(--muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .public-package-info code {
          color: var(--text);
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .public-action-button {
          box-sizing: border-box;
          width: 100%;
          min-height: 48px;
          padding: 12px 18px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border: 1px solid var(--cyan);
          border-radius: 10px;
          color: #061522;
          background: linear-gradient(
            110deg,
            var(--cyan),
            #65e6bd
          );
          font-size: 14px;
          font-weight: 850;
          text-align: center;
          text-decoration: none;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            opacity 0.2s ease;
        }

        .public-action-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(40, 217, 237, 0.18);
        }

        .public-action-button:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .public-coming-soon {
          padding: 15px;
          border: 1px solid var(--line);
          border-radius: 10px;
          color: var(--text);
          background: var(--panel);
          text-align: center;
        }

        .public-coming-soon strong {
          color: var(--cyan);
          font-size: 14px;
        }

        .public-coming-soon p {
          margin: 6px 0 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.6;
        }

        .public-action-unavailable {
          margin: 0;
          padding: 12px;
          color: var(--muted);
          font-size: 12px;
          text-align: center;
        }

        .product-features-area {
          box-sizing: border-box;
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          padding: 0 0 35px;
        }

        .product-features-area :global(.product-detail-features-compact) {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          aspect-ratio: 1 / 1;
        }

        @media (max-width: 600px) {
          .public-product-action {
            padding: 16px 12px;
          }

          .public-action-button {
            min-height: 46px;
            font-size: 13px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .public-action-button {
            transition: none;
          }

          .public-action-button:hover {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}
