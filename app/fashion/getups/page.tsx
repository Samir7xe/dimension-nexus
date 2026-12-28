
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getImageUrl(image: {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
}) {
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

export default async function FashionGetupsPage() {
  const getups = await prisma.fashionGetup.findMany({
    where: {
      isActive: true,
      products: {
        some: {
          product: {
            is: {
              type: "FASHION",
              publishStatus: "published",
              isVisible: true,
              category: {
                is: {
                  scope: "FASHION",
                  isVisible: true,
                },
              },
            },
          },
        },
      },
    },
    select: {
      id: true,
      displayOrder: true,
      image: {
        select: {
          id: true,
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
    },
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "desc" },
    ],
  });

  const cards = getups
    .map((getup) => ({
      id: getup.id,
      imageUrl: getImageUrl(getup.image),
      imageAlt: getup.image.altText || "Fashion Full Getup",
    }))
    .filter(
      (getup): getup is {
        id: string;
        imageUrl: string;
        imageAlt: string;
      } => getup.imageUrl !== null
    );

  return (
    <main className="getups-page">
      <div className="getups-header">
        <SiteHeader variant="back" backHref="/fashion" />
      </div>

      <section className="getups-main">
        <header className="getups-heading">
          <span>DIMENSION NEXUS / FASHION</span>
          <h1>All Getup</h1>
          <p>Discover complete fashion combinations.</p>
        </header>

        {cards.length === 0 ? (
          <div className="getups-empty">
            <span aria-hidden="true">✦</span>
            <h2>Something New Is Coming</h2>
            <p>
              Fashion Getups will appear here when published.
            </p>
          </div>
        ) : (
          <div className="getups-grid">
            {cards.map((getup, index) => (
              <Link
                key={getup.id}
                href={`/fashion/getups/${encodeURIComponent(getup.id)}`}
                prefetch={true}
                className="getup-card"
                aria-label={`View Fashion Getup ${index + 1}`}
              >
                <div className="getup-image-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getup.imageUrl}
                    alt={getup.imageAlt}
                    loading={index < 4 ? "eager" : "lazy"}
                    decoding="async"
                  />

                  <div className="getup-image-overlay">
                    <span>DIMENSION NEXUS / STYLE EDIT</span>
                    <strong>COMPLETE THE LOOK</strong>
                    <small>Explore This Getup <span aria-hidden="true">↗</span></small>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="getups-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .getups-page {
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

        .getups-header {
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .getups-main {
          width: min(1200px, 100%);
          margin: 0 auto;
          padding: 18px 22px 65px;
        }

        .getups-heading {
          margin-bottom: 20px;
        }

        .getups-heading > span {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .18em;
        }

        .getups-heading h1 {
          margin: 7px 0 4px;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.04em;
        }

        .getups-heading p {
          margin: 0;
          color: var(--muted);
          font-size: 12px;
        }

        .getups-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .getup-card {
          display: block;
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--line);
          border-radius: 11px;
          background: var(--surface-card);
          text-decoration: none;
          transition:
            border-color .2s ease,
            transform .2s ease;
        }

        .getup-card:hover {
          border-color: var(--cyan);
          transform: translateY(-2px);
        }

        .getup-image-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-soft);
        }

        .getup-image-wrap img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .35s ease;
        }

        .getup-card:hover .getup-image-wrap img {
          transform: scale(1.045);
        }

        .getup-image-overlay {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
          padding: 38px 13px 13px;
          background: linear-gradient(
            0deg,
            rgba(5, 10, 20, .82) 0%,
            rgba(5, 10, 20, .48) 55%,
            transparent 100%
          );
          color: #fff;
          pointer-events: none;
        }

        .getup-image-overlay > span {
          color: rgba(255, 255, 255, .78);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .15em;
        }

        .getup-image-overlay strong {
          color: #fff;
          font-size: clamp(11px, 2vw, 15px);
          font-weight: 900;
          letter-spacing: .045em;
        }

        .getup-image-overlay small {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--cyan);
          font-size: 9px;
          font-weight: 800;
        }

        .getups-empty {
          padding: 48px 18px;
          border: 1px solid var(--line);
          border-radius: 13px;
          background: var(--surface);
          color: var(--muted);
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }

        .getups-empty > span {
          color: var(--cyan);
          font-size: 38px;
        }

        .getups-empty h2 {
          color: var(--text);
          font-size: 18px;
        }

        .getups-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 22px max(22px, calc((100% - 1200px) / 2));
          border-top: 1px solid var(--line);
          color: var(--muted);
          font-size: 10px;
        }

        .getups-footer a {
          color: var(--cyan);
          font-weight: 900;
          text-decoration: none;
        }

        @media (max-width: 600px) {
          .getups-main {
            padding: 13px 12px 50px;
          }

          .getups-grid {
            gap: 8px;
          }

          .getup-card {
            border-radius: 8px;
          }

          .getup-image-overlay {
            gap: 4px;
            padding: 29px 8px 9px;
          }

          .getup-image-overlay > span {
            font-size: 6px;
          }

          .getup-image-overlay strong {
            font-size: 10px;
          }

          .getup-image-overlay small {
            font-size: 8px;
          }

          .getups-footer {
            flex-direction: column;
            padding: 20px 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .getups-page *,
          .getups-page *::before,
          .getups-page *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
