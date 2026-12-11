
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

    if (config?.isEnabled) {
      if (config.mode === "APK") {
        href = safeUrl(config.apkUrl);
        action = "Download APK";
        status = href ? "Available for Download" : "Coming Soon";
        disabled = !href;
      } else if (config.mode === "PLAY_STORE") {
        href = safeUrl(config.playStoreUrl);
        action = "Get on Play Store";
        status = href ? "Available on Play Store" : "Coming Soon";
        disabled = !href;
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
    };
  });

  return (
    <main className="downloads-page">
      <style>{`
        .downloads-page {
          min-height: 100vh;
          padding: 30px 7% 35px;
          color: #eaf8f7;
          background: radial-gradient(ellipse at 80% 5%, #103b3c 0%, transparent 35%), #06131b;
          font-family: Arial, sans-serif;
        }
        .downloads-page a { color: inherit; text-decoration: none; }
        .downloads-back { color: #72d9ca !important; font-size: 14px; }
        .downloads-hero { max-width: 950px; margin: 85px auto 45px; }
        .downloads-label { color: #67cfc0; font-size: 11px; font-weight: 700; letter-spacing: .22em; }
        .downloads-hero h1 { font-size: clamp(42px, 8vw, 72px); letter-spacing: -.06em; margin: 18px 0; }
        .downloads-hero h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent;
          background-clip: text;
        }
        .downloads-hero p { max-width: 650px; color: #91aab1; font-size: 14px; line-height: 1.9; }
        .downloads-list { max-width: 950px; margin: auto; display: grid; gap: 18px; }
        .download-card {
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 20px; padding: 26px;
          border: 1px solid #20464a; border-radius: 18px;
          background: linear-gradient(120deg,#0c292d,#0b2029);
        }
        .download-info { display: flex; align-items: center; gap: 18px; min-width: 0; }
        .download-icon {
          width: 58px; height: 58px; flex: 0 0 58px;
          display: grid; place-items: center;
          overflow: hidden; border: 1px solid #28615d; border-radius: 16px;
          color: #72d9ca; font-size: 25px; background: #102f32;
        }
        .download-icon img { width: 100%; height: 100%; object-fit: cover; }
        .download-info h2 { margin: 0 0 8px; font-size: 19px; overflow-wrap: anywhere; }
        .download-info p { margin: 0; color: #91aab1; font-size: 13px; line-height: 1.8; }
        .download-status { color: #72d9ca; font-size: 12px; margin-top: 7px; }
        .download-action {
          display: inline-block; padding: 12px 18px; border-radius: 10px;
          border: 1px solid #398f85; color: #8ce5d6 !important;
          font-size: 13px; font-weight: 700;
        }
        .download-action.disabled { opacity: .5; border-color: #456067; }
        .downloads-empty {
          padding: 38px 24px; text-align: center;
          border: 1px solid #20464a; border-radius: 18px;
          background: #0b2029;
        }
        .downloads-empty h2 { margin: 0 0 12px; font-size: 21px; }
        .downloads-empty p { color: #91aab1; font-size: 14px; line-height: 1.8; }
        .downloads-note {
          max-width: 950px; margin: 24px auto 0; padding: 18px;
          border: 1px solid #31534d; border-radius: 12px;
          color: #a0b5ba; background: #081a22;
          font-size: 13px; line-height: 1.8;
        }
        .downloads-footer {
          max-width: 950px; margin: 65px auto 0; padding-top: 22px;
          border-top: 1px solid #1d3b43; display: flex;
          justify-content: space-between; flex-wrap: wrap; gap: 12px;
          color: #79949c; font-size: 12px;
        }
        .downloads-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .downloads-page { padding: 25px 5% 20px; }
          .downloads-hero { margin: 65px auto 35px; }
          .download-card { padding: 20px; }
          .download-action { width: 100%; text-align: center; }
        }
      `}</style>

      <Link className="downloads-back" href="/">
        Back to Home
      </Link>

      <header className="downloads-hero">
        <span className="downloads-label">APPS / DOWNLOADS</span>
        <h1>Get Your <span>Apps.</span></h1>
        <p>
          Explore published DIMENSION NEXUS applications and digital
          products. Download or open products using their official links.
        </p>
      </header>

      <div className="downloads-list">
        {items.length === 0 ? (
          <div className="downloads-empty">
            <h2>No Products Published Yet</h2>
            <p>
              Products will appear here after they are published
              from the Admin Panel.
            </p>
          </div>
        ) : (
          items.map(item => (
            <article className="download-card" key={item.id}>
              <div className="download-info">
                <div className="download-icon">
                  {item.logo?.fileUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.logo.fileUrl}
                      alt={item.logo.altText || `${item.name} logo`}
                    />
                  ) : (
                    "✦"
                  )}
                </div>

                <div>
                  <h2>{item.name}</h2>
                  <p>
                    {getTypeLabel(item.type)}
                    {item.shortDescription
                      ? ` · ${item.shortDescription}`
                      : ""}
                  </p>
                  <div className="download-status">{item.status}</div>
                </div>
              </div>

              {item.disabled ? (
                <span className="download-action disabled">
                  {item.action}
                </span>
              ) : item.href ? (
                <a
                  className="download-action"
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.action}
                </a>
              ) : (
                <Link
                  className="download-action"
                  href={`/products/${encodeURIComponent(item.slug)}`}
                >
                  {item.action}
                </Link>
              )}
            </article>
          ))
        )}
      </div>

      <div className="downloads-note">
        Download availability and version information are managed
        through the DIMENSION NEXUS Admin Panel. Only use official
        product links.
      </div>

      <footer className="downloads-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <Link href="/">Home</Link>
      </footer>
    </main>
  );
}
