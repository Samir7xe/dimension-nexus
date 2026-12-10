
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getProductTypeLabel(type: string) {
  const labels: Record<string, string> = {
    ANDROID_APK: "Android Application",
    PLAY_STORE_APP: "Play Store App",
    WEBSITE: "Website",
    WEB_APP: "Web Application",
    ONLINE_TOOL: "Online Tool",
    DIGITAL_PRODUCT: "Digital Product",
  };

  return labels[type] || "Digital Product";
}

function getAction(product: {
  slug: string;
  downloadConfig: {
    mode: "APK" | "PLAY_STORE" | "COMING_SOON";
    apkUrl: string | null;
    playStoreUrl: string | null;
    comingSoonMessage: string | null;
    isEnabled: boolean;
  } | null;
}) {
  const config = product.downloadConfig;

  if (!config || !config.isEnabled) {
    return {
      label: "View Product",
      href: null,
      disabled: false,
    };
  }

  if (config.mode === "APK" && config.apkUrl) {
    return {
      label: "Download APK",
      href: config.apkUrl,
      disabled: false,
    };
  }

  if (config.mode === "PLAY_STORE" && config.playStoreUrl) {
    return {
      label: "Get on Play Store",
      href: config.playStoreUrl,
      disabled: false,
    };
  }

  return {
    label: config.comingSoonMessage || "Coming Soon",
    href: null,
    disabled: true,
  };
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
      category: {
        select: {
          name: true,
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
              altText: true,
              mediaType: true,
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

  const action = getAction(product);
  const description =
    product.description ||
    product.shortDescription ||
    "Product information will be updated soon.";

  const categoryName =
    product.category?.name ||
    getProductTypeLabel(product.type);

  const safeActionUrl = (() => {
    if (!action.href) return null;

    try {
      const url = new URL(action.href);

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
  })();

  return (
    <main className="inner-page product-details-page">
      <header className="inner-page-header">
        <Link className="back-home" href="/products">
          ← All Products
        </Link>

        <span className="eyebrow">
          DIMENSION NEXUS / PRODUCT DETAILS
        </span>

        <span className="product-status">
          AVAILABLE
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
        {product.logo?.fileUrl && (
          <div className="product-details-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.logo.fileUrl}
              alt={
                product.logo.altText ||
                `${product.name} logo`
              }
            />
          </div>
        )}

        <h2>About this product</h2>

        <p>{description}</p>

        {product.shortDescription &&
          product.description && (
            <>
              <h2>Overview</h2>
              <p>{product.shortDescription}</p>
            </>
          )}

        {product.mediaItems.length > 0 && (
          <>
            <h2>Product Gallery</h2>

            <div className="product-gallery">
              {product.mediaItems.map(item => (
                <div key={item.id}>
                  {item.media.mediaType === "IMAGE" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.media.fileUrl}
                      alt={
                        item.media.altText ||
                        item.media.name ||
                        product.name
                      }
                      loading="lazy"
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <h2>Product overview</h2>

        <ul>
          <li>
            Product type: {getProductTypeLabel(product.type)}
          </li>
          <li>
            Category: {categoryName}
          </li>
          {product.subcategory?.name && (
            <li>
              Subcategory: {product.subcategory.name}
            </li>
          )}
        </ul>

        <div className="product-details-actions">
          {action.disabled ? (
            <span className="product-action product-action-disabled">
              {action.label}
            </span>
          ) : safeActionUrl ? (
            <a
              className="product-action product-action-button"
              href={safeActionUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {action.label}
            </a>
          ) : (
            <Link
              className="product-action product-action-button"
              href={`/products/${encodeURIComponent(product.slug)}`}
            >
              View Product
            </Link>
          )}

          <Link className="product-see-more" href="/products">
            Back to Products
          </Link>
        </div>
      </section>

      <footer className="inner-page-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>
    </main>
  );
}
