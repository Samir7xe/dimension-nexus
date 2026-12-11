
import Link from "next/link";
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
      label: "Explore Product",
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
    <main id="dn-products-page">
      <style>{`
        #dn-products-page {
          --dn-bg: #04131b;
          --dn-panel: #0a2631;
          --dn-text: #f0fbfa;
          --dn-muted: #9bb4b9;
          --dn-cyan: #38dff5;
          --dn-line: rgba(169,220,220,.15);
          min-height: 100vh;
          padding: 0 22px;
          color: var(--dn-text);
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            radial-gradient(ellipse at 10% 65%, rgba(17,91,81,.10), transparent 35%),
            var(--dn-bg);
          overflow: hidden;
        }

        #dn-products-page * {
          box-sizing: border-box;
        }

        #dn-products-page .dn-container {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
        }

        #dn-products-page .dn-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          border-bottom: 1px solid var(--dn-line);
        }

        #dn-products-page .dn-back {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
          transition: color .2s ease;
        }

        #dn-products-page .dn-back:hover {
          color: var(--dn-cyan);
        }

        #dn-products-page .dn-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .16em;
          text-align: right;
        }

        #dn-products-page .dn-header {
          padding: 76px 0 45px;
          max-width: 760px;
        }

        #dn-products-page .dn-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .22em;
        }

        #dn-products-page .dn-eyebrow::before {
          content: "";
          width: 24px;
          height: 2px;
          border-radius: 5px;
          background: var(--dn-cyan);
        }

        #dn-products-page .dn-header h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 66px);
          font-weight: 700;
          line-height: 1.12;
          letter-spacing: -.055em;
        }

        #dn-products-page .dn-header h1 span {
          color: var(--dn-cyan);
        }

        #dn-products-page .dn-header p {
          max-width: 570px;
          margin: 20px 0 0;
          color: var(--dn-muted);
          font-size: 15px;
          line-height: 1.9;
        }

        #dn-products-page .dn-list {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
          padding: 10px 0 100px;
        }

        #dn-products-page .dn-card {
          position: relative;
          min-width: 0;
          min-height: 290px;
          padding: 25px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          border: 1px solid var(--dn-line);
          border-radius: 17px;
          background: linear-gradient(145deg, rgba(12,43,55,.94), rgba(6,25,35,.96));
          box-shadow: 0 14px 45px rgba(0,0,0,.13);
          transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
        }

        #dn-products-page .dn-card:hover {
          transform: translateY(-5px);
          border-color: rgba(56,223,245,.42);
          box-shadow: 0 20px 50px rgba(0,0,0,.22);
        }

        #dn-products-page .dn-card-top {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 27px;
        }

        #dn-products-page .dn-logo {
          width: 58px;
          height: 58px;
          flex: 0 0 58px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 15px;
          background: rgba(56,223,245,.08);
          color: var(--dn-cyan);
          font-family: "Space Grotesk", sans-serif;
          font-size: 20px;
          font-weight: 700;
        }

        #dn-products-page .dn-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        #dn-products-page .dn-status {
          max-width: 65%;
          padding: 7px 10px;
          border: 1px solid rgba(76,227,160,.24);
          border-radius: 30px;
          background: rgba(76,227,160,.07);
          color: #7be4b2;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .08em;
          text-align: center;
        }

        #dn-products-page .dn-category {
          margin-bottom: 10px;
          color: #70d3ca;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .15em;
          text-transform: uppercase;
        }

        #dn-products-page .dn-card h2 {
          margin: 0;
          color: #f0fbfa;
          font-family: "Space Grotesk", sans-serif;
          font-size: 23px;
          font-weight: 700;
          line-height: 1.3;
          overflow-wrap: anywhere;
        }

        #dn-products-page .dn-card p {
          margin: 13px 0 24px;
          color: var(--dn-muted);
          font-size: 13px;
          line-height: 1.85;
          overflow-wrap: anywhere;
        }

        #dn-products-page .dn-actions {
          width: 100%;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: auto;
          padding-top: 8px;
        }

        #dn-products-page .dn-button {
          min-height: 43px;
          padding: 0 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(56,223,245,.42);
          border-radius: 8px;
          background: rgba(56,223,245,.09);
          color: #c8faff;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
          transition: .2s ease;
        }

        #dn-products-page .dn-button:hover {
          border-color: var(--dn-cyan);
          background: var(--dn-cyan);
          color: #031c25;
        }

        #dn-products-page .dn-button-primary {
          background: linear-gradient(110deg, #38dff5, #16b9b0);
          border-color: transparent;
          color: #03202a;
        }

        #dn-products-page .dn-button-primary:hover {
          filter: brightness(1.08);
          color: #03202a;
        }

        #dn-products-page .dn-button-disabled {
          color: #a5b9bc;
          border-color: var(--dn-line);
          background: rgba(255,255,255,.035);
          cursor: default;
        }

        #dn-products-page .dn-empty {
          grid-column: 1 / -1;
          min-height: 270px;
          padding: 42px 25px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 1px dashed rgba(56,223,245,.28);
          border-radius: 18px;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(56,223,245,.09), transparent 65%),
            rgba(7,29,39,.7);
          text-align: center;
        }

        #dn-products-page .dn-empty-icon {
          width: 58px;
          height: 58px;
          margin-bottom: 21px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.28);
          border-radius: 17px;
          background: rgba(56,223,245,.08);
          color: var(--dn-cyan);
          font-size: 25px;
        }

        #dn-products-page .dn-empty h2 {
          margin: 0;
          color: #edffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(22px, 4vw, 29px);
          line-height: 1.3;
        }

        #dn-products-page .dn-empty p {
          max-width: 470px;
          margin: 13px 0 0;
          color: var(--dn-muted);
          font-size: 13px;
          line-height: 1.9;
        }

        #dn-products-page .dn-footer {
          min-height: 100px;
          padding: 25px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          border-top: 1px solid var(--dn-line);
        }

        #dn-products-page .dn-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 12px;
          letter-spacing: .12em;
        }

        #dn-products-page .dn-footer span {
          color: #78969b;
          font-size: 11px;
          text-align: right;
        }

        @media (max-width: 900px) {
          #dn-products-page .dn-list {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          #dn-products-page {
            padding: 0 19px;
          }

          #dn-products-page .dn-topbar {
            min-height: 66px;
          }

          #dn-products-page .dn-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-products-page .dn-header {
            padding: 54px 0 30px;
          }

          #dn-products-page .dn-eyebrow {
            margin-bottom: 17px;
            font-size: 9px;
            letter-spacing: .16em;
          }

          #dn-products-page .dn-header p {
            margin-top: 15px;
            font-size: 13px;
            line-height: 1.85;
          }

          #dn-products-page .dn-list {
            grid-template-columns: 1fr;
            gap: 15px;
            padding: 5px 0 65px;
          }

          #dn-products-page .dn-card {
            min-height: 260px;
            padding: 22px;
            border-radius: 14px;
          }

          #dn-products-page .dn-card-top {
            margin-bottom: 22px;
          }

          #dn-products-page .dn-card h2 {
            font-size: 21px;
          }

          #dn-products-page .dn-empty {
            min-height: 245px;
            padding: 32px 19px;
          }

          #dn-products-page .dn-empty p {
            font-size: 12px;
          }

          #dn-products-page .dn-footer {
            min-height: 85px;
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 8px;
          }

          #dn-products-page .dn-footer span {
            text-align: left;
          }
        }
      `}</style>

      <div className="dn-container">
        <nav className="dn-topbar" aria-label="Page navigation">
          <Link className="dn-back" href="/">
            <span aria-hidden="true">←</span>
            <span>Home</span>
          </Link>

          <span className="dn-brand">
            DIMENSION NEXUS
          </span>
        </nav>

        <header className="dn-header">
          <div className="dn-eyebrow">
            OUR DIGITAL ECOSYSTEM
          </div>

          <h1>
            Our <span>Products.</span>
          </h1>

          <p>
            Discover the digital experiences and technology
            platforms we are building.
          </p>
        </header>

        <section
          className="dn-list"
          aria-label="Published products"
        >
          {products.length === 0 ? (
            <div className="dn-empty">
              <div className="dn-empty-icon" aria-hidden="true">
                ◇
              </div>

              <h2>No Products Published Yet</h2>

              <p>
                Our products will appear here when they are
                published. Please check back soon.
              </p>
            </div>
          ) : (
            products.map(product => {
              const action = getProductAction(product);
              const description =
                product.shortDescription || product.description;

              return (
                <article className="dn-card" key={product.id}>
                  <div className="dn-card-top">
                    <div className="dn-logo">
                      {product.logo?.fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.logo.fileUrl}
                          alt={
                            product.logo.altText ||
                            `${product.name} logo`
                          }
                        />
                      ) : (
                        <span>
                          {product.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <span className="dn-status">
                      {product.downloadConfig?.isEnabled &&
                      product.downloadConfig.mode === "COMING_SOON"
                        ? "COMING SOON"
                        : "PUBLISHED"}
                    </span>
                  </div>

                  <span className="dn-category">
                    {product.category?.name ||
                      getProductTypeLabel(product.type)}
                  </span>

                  <h2>{product.name}</h2>

                  {description && <p>{description}</p>}

                  <div className="dn-actions">
                    <Link
                      className="dn-button"
                      href={`/products/${encodeURIComponent(product.slug)}`}
                    >
                      View Details
                    </Link>

                    {action.disabled ? (
                      <span className="dn-button dn-button-disabled">
                        {action.label}
                      </span>
                    ) : (
                      <a
                        className="dn-button dn-button-primary"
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

        <footer className="dn-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
        </footer>
      </div>
    </main>
  );
}
