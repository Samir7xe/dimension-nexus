
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getTypeLabel(type: string) {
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

function safeUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export default async function DownloadsPage() {
  const products = await prisma.product.findMany({
    where: {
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
      type: true,
      shortDescription: true,
      description: true,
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
    orderBy: [
      { displayOrder: "asc" },
      { priority: "desc" },
      { createdAt: "desc" },
    ],
    take: 500,
  });

  const items = products.map(product => {
    const config = product.downloadConfig;
    let href: string | null = null;
    let action = "View Product";
    let status = "Product Information";
    let disabled = false;
    let external = false;

    if (config?.isEnabled) {
      if (config.mode === "APK") {
        href = safeUrl(config.apkUrl);
        action = "Download APK";
        status = href ? "Available for Download" : "Coming Soon";
        disabled = !href;
        external = Boolean(href);
      } else if (config.mode === "PLAY_STORE") {
        href = safeUrl(config.playStoreUrl);
        action = "Get on Play Store";
        status = href ? "Available on Play Store" : "Coming Soon";
        disabled = !href;
        external = Boolean(href);
      } else {
        action = config.comingSoonMessage || "Coming Soon";
        status = "Coming Soon";
        disabled = true;
      }
    }

    return {
      ...product,
      href,
      action,
      status,
      disabled,
      external,
    };
  });

  return (
    <main id="dn-downloads">
      <style>{`
        #dn-downloads {
          min-height: 100vh;
          padding: 0 22px;
          color: #f0fbfa;
          background:
            radial-gradient(ellipse at 85% 8%, rgba(14,106,113,.16), transparent 34%),
            #04131b;
          font-family: "DM Sans", sans-serif;
        }

        #dn-downloads * {
          box-sizing: border-box;
        }

        #dn-downloads .dn-container {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
        }

        #dn-downloads .dn-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          border-bottom: 1px solid rgba(169,220,220,.15);
        }

        #dn-downloads .dn-back {
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
        }

        #dn-downloads .dn-back:hover {
          color: #38dff5;
        }

        #dn-downloads .dn-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-downloads .dn-hero {
          padding: 72px 0 38px;
          max-width: 720px;
        }

        #dn-downloads .dn-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 19px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-downloads .dn-eyebrow::before {
          content: "";
          width: 23px;
          height: 2px;
          background: #38dff5;
        }

        #dn-downloads .dn-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 64px);
          line-height: 1.13;
          letter-spacing: -.055em;
        }

        #dn-downloads .dn-hero h1 span {
          color: #38dff5;
        }

        #dn-downloads .dn-hero p {
          max-width: 610px;
          margin: 19px 0 0;
          color: #9bb4b9;
          font-size: 14px;
          line-height: 1.9;
        }

        #dn-downloads .dn-list {
          display: grid;
          gap: 17px;
          padding: 8px 0 28px;
        }

        #dn-downloads .dn-card {
          min-width: 0;
          padding: 23px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 22px;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 15px;
          background: linear-gradient(125deg, rgba(12,43,55,.95), rgba(6,25,35,.96));
          transition: border-color .2s ease, transform .2s ease;
        }

        #dn-downloads .dn-card:hover {
          border-color: rgba(56,223,245,.4);
          transform: translateY(-3px);
        }

        #dn-downloads .dn-info {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 17px;
        }

        #dn-downloads .dn-icon {
          width: 60px;
          height: 60px;
          flex: 0 0 60px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 15px;
          background: rgba(56,223,245,.08);
          color: #38dff5;
          font-size: 23px;
          font-weight: 700;
        }

        #dn-downloads .dn-icon img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        #dn-downloads .dn-info-content {
          min-width: 0;
        }

        #dn-downloads .dn-type {
          margin-bottom: 6px;
          color: #70d3ca;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        #dn-downloads .dn-info h2 {
          margin: 0;
          color: #f0fbfa;
          font-family: "Space Grotesk", sans-serif;
          font-size: 19px;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        #dn-downloads .dn-description {
          margin: 7px 0 0;
          color: #9bb4b9;
          font-size: 12px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        #dn-downloads .dn-status {
          display: inline-flex;
          margin-top: 10px;
          padding: 6px 9px;
          border: 1px solid rgba(76,227,160,.2);
          border-radius: 30px;
          background: rgba(76,227,160,.06);
          color: #83dfb5;
          font-size: 9px;
          font-weight: 700;
        }

        #dn-downloads .dn-action {
          min-height: 43px;
          flex: 0 0 auto;
          padding: 0 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(56,223,245,.4);
          border-radius: 8px;
          background: rgba(56,223,245,.08);
          color: #c8faff;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
          transition: .2s ease;
          text-align: center;
        }

        #dn-downloads .dn-action:hover {
          border-color: #38dff5;
          background: #38dff5;
          color: #031c25;
        }

        #dn-downloads .dn-action-primary {
          border-color: transparent;
          background: linear-gradient(110deg, #38dff5, #16b9b0);
          color: #03202a;
        }

        #dn-downloads .dn-action-disabled {
          border-color: rgba(169,220,220,.15);
          background: rgba(255,255,255,.035);
          color: #9bb4b9;
          cursor: default;
        }

        #dn-downloads .dn-empty {
          min-height: 255px;
          padding: 38px 22px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 1px dashed rgba(56,223,245,.28);
          border-radius: 17px;
          background: rgba(7,29,39,.75);
          text-align: center;
        }

        #dn-downloads .dn-empty-icon {
          width: 55px;
          height: 55px;
          margin-bottom: 18px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 15px;
          background: rgba(56,223,245,.08);
          color: #38dff5;
          font-size: 24px;
        }

        #dn-downloads .dn-empty h2 {
          margin: 0;
          font-family: "Space Grotesk", sans-serif;
          font-size: 24px;
          line-height: 1.35;
        }

        #dn-downloads .dn-empty p {
          max-width: 450px;
          margin: 12px 0 0;
          color: #9bb4b9;
          font-size: 13px;
          line-height: 1.85;
        }

        #dn-downloads .dn-note {
          margin: 22px 0 0;
          padding: 17px 19px;
          border: 1px solid rgba(169,220,220,.13);
          border-radius: 11px;
          background: rgba(7,26,35,.75);
          color: #9bb4b9;
          font-size: 12px;
          line-height: 1.85;
        }

        #dn-downloads .dn-footer {
          min-height: 95px;
          margin-top: 58px;
          padding: 22px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          border-top: 1px solid rgba(169,220,220,.15);
        }

        #dn-downloads .dn-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-downloads .dn-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-downloads .dn-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media (max-width: 650px) {
          #dn-downloads {
            padding: 0 19px;
          }

          #dn-downloads .dn-topbar {
            min-height: 66px;
          }

          #dn-downloads .dn-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-downloads .dn-hero {
            padding: 53px 0 29px;
          }

          #dn-downloads .dn-hero p {
            margin-top: 14px;
            font-size: 13px;
          }

          #dn-downloads .dn-card {
            padding: 19px;
            align-items: stretch;
            flex-direction: column;
            gap: 17px;
          }

          #dn-downloads .dn-info {
            align-items: flex-start;
            gap: 13px;
          }

          #dn-downloads .dn-icon {
            width: 52px;
            height: 52px;
            flex-basis: 52px;
            border-radius: 13px;
          }

          #dn-downloads .dn-info h2 {
            font-size: 17px;
          }

          #dn-downloads .dn-description {
            font-size: 11px;
          }

          #dn-downloads .dn-action {
            width: 100%;
            min-height: 45px;
          }

          #dn-downloads .dn-empty {
            min-height: 230px;
            padding: 30px 18px;
          }

          #dn-downloads .dn-empty h2 {
            font-size: 21px;
          }

          #dn-downloads .dn-empty p {
            font-size: 12px;
          }

          #dn-downloads .dn-footer {
            align-items: flex-start;
            flex-direction: column;
            justify-content: center;
            gap: 9px;
          }
        }
      `}</style>

      <div className="dn-container">
        <nav className="dn-topbar" aria-label="Page navigation">
          <Link className="dn-back" href="/">
            Back to Home
          </Link>
          <span className="dn-brand">DIMENSION NEXUS</span>
        </nav>

        <header className="dn-hero">
          <div className="dn-eyebrow">APPS & DOWNLOADS</div>
          <h1>
            Get Your <span>Apps.</span>
          </h1>
          <p>
            Explore published DIMENSION NEXUS applications and
            digital products. Download or open products using
            their official links.
          </p>
        </header>

        <section className="dn-list" aria-label="Available downloads">
          {items.length === 0 ? (
            <div className="dn-empty">
              <div className="dn-empty-icon" aria-hidden="true">
                ↓
              </div>
              <h2>No Products Published Yet</h2>
              <p>
                Products will appear here after they are published
                from the Admin Panel.
              </p>
            </div>
          ) : (
            items.map(item => (
              <article className="dn-card" key={item.id}>
                <div className="dn-info">
                  <div className="dn-icon">
                    {item.logo?.fileUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.logo.fileUrl}
                        alt={item.logo.altText || `${item.name} logo`}
                      />
                    ) : (
                      <span>{item.name.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>

                  <div className="dn-info-content">
                    <div className="dn-type">
                      {getTypeLabel(item.type)}
                    </div>
                    <h2>{item.name}</h2>
                    {(item.shortDescription || item.description) && (
                      <p className="dn-description">
                        {item.shortDescription || item.description}
                      </p>
                    )}
                    <span className="dn-status">{item.status}</span>
                  </div>
                </div>

                {item.disabled ? (
                  <span className="dn-action dn-action-disabled">
                    {item.action}
                  </span>
                ) : item.href && item.external ? (
                  <a
                    className="dn-action dn-action-primary"
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.action}
                  </a>
                ) : (
                  <Link
                    className="dn-action"
                    href={`/products/${encodeURIComponent(item.slug)}`}
                  >
                    {item.action}
                  </Link>
                )}
              </article>
            ))
          )}
        </section>

        <div className="dn-note">
          Download availability and version information are managed
          through the DIMENSION NEXUS Admin Panel. Only use official
          product links.
        </div>

        <footer className="dn-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
