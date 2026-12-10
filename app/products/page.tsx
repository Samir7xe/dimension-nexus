
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getProductTypeLabel(type: string) {
  const labels: Record<string, string> = {
    ANDROID_APK: "ANDROID APPLICATION",
    PLAY_STORE_APP: "PLAY STORE APP",
    WEBSITE: "WEBSITE",
    WEB_APP: "WEB APPLICATION",
    ONLINE_TOOL: "ONLINE TOOL",
    DIGITAL_PRODUCT: "DIGITAL PRODUCT",
  };

  return labels[type] || "DIGITAL PRODUCT";
}

function getProductAction(product: {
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
      href: `/products/${encodeURIComponent(product.slug)}`,
      disabled: false,
      external: false,
    };
  }

  if (config.mode === "APK" && config.apkUrl) {
    return {
      label: "Download APK",
      href: config.apkUrl,
      disabled: false,
      external: true,
    };
  }

  if (config.mode === "PLAY_STORE" && config.playStoreUrl) {
    return {
      label: "Get on Play Store",
      href: config.playStoreUrl,
      disabled: false,
      external: true,
    };
  }

  return {
    label: config.comingSoonMessage || "Coming Soon",
    href: "",
    disabled: true,
    external: false,
  };
}

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: {
      publishStatus: "published",
      isVisible: true,
    },
    orderBy: [
      { displayOrder: "asc" },
      { priority: "desc" },
      { publishedAt: "desc" },
      { createdAt: "desc" },
    ],
    take: 100,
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
      logo: {
        select: {
          fileUrl: true,
          altText: true,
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

  return (
    <main className="inner-page">
      <header className="inner-page-header">
        <a className="back-home" href="/">
          ← Home
        </a>

        <span className="eyebrow">
          DIMENSION NEXUS / PRODUCTS
        </span>

        <h1>
          Our <span>Products.</span>
        </h1>

        <p>
          Discover the digital experiences and technology platforms
          we are building.
        </p>
      </header>

      <section className="product-list">
        {products.length === 0 ? (
          <article className="product-detail-card">
            <div className="product-detail-top">
              <div className="product-detail-mark">DN</div>
              <span className="product-status">COMING SOON</span>
            </div>

            <h2>No Products Published Yet</h2>

            <p>
              Our products will appear here when they are published.
              Please check back soon.
            </p>
          </article>
        ) : (
          products.map(product => {
            const action = getProductAction(product);
            const description =
              product.shortDescription || product.description;

            return (
              <article
                className="product-detail-card"
                key={product.id}
              >
                <div className="product-detail-top">
                  <div className="product-detail-mark">
                    {product.logo?.fileUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.logo.fileUrl}
                        alt={
                          product.logo.altText ||
                          `${product.name} logo`
                        }
                        loading="lazy"
                      />
                    ) : (
                      <span>
                        {product.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <span className="product-status">
                    AVAILABLE
                  </span>
                </div>

                <span className="product-category">
                  {product.category?.name ||
                    getProductTypeLabel(product.type)}
                </span>

                <h2>{product.name}</h2>

                {description && <p>{description}</p>}

                <div className="product-details-actions">
                  <a
                    className="product-see-more"
                    href={`/products/${encodeURIComponent(product.slug)}`}
                  >
                    See More
                  </a>

                  {action.disabled ? (
                    <span className="product-action product-action-disabled">
                      {action.label}
                    </span>
                  ) : (
                    <a
                      className="product-action product-action-button"
                      href={action.href}
                      target={action.external ? "_blank" : undefined}
                      rel={
                        action.external
                          ? "noopener noreferrer"
                          : undefined
                      }
                    >
                      {action.label}
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      <footer className="inner-page-footer">
        <a href="/">DIMENSION NEXUS</a>
        <span>Innovating Beyond Dimensions.</span>
      </footer>
    </main>
  );
}
