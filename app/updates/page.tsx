
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function formatDate(date: Date | null) {
  if (!date) return "Latest Update";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getTypeLabel(type: string) {
  const labels: Record<string, string> = {
    INFO: "INFORMATION",
    SUCCESS: "SUCCESS",
    WARNING: "NOTICE",
    IMPORTANT: "IMPORTANT",
  };

  return labels[type] || "UPDATE";
}

export default async function UpdatesPage() {
  const now = new Date();

  const announcements = await prisma.announcement.findMany({
    where: {
      isVisible: true,
      isActive: true,
      AND: [
        {
          OR: [
            { startsAt: null },
            { startsAt: { lte: now } },
          ],
        },
        {
          OR: [
            { endsAt: null },
            { endsAt: { gte: now } },
          ],
        },
      ],
    },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      isGlobal: true,
      createdAt: true,
      startsAt: true,
      products: {
        select: {
          product: {
            select: {
              name: true,
              slug: true,
              publishStatus: true,
              isVisible: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 50,
  });

  const visibleAnnouncements = announcements.filter(item => {
    if (item.isGlobal) return true;

    return item.products.some(
      ({ product }) =>
        product.publishStatus === "published" &&
        product.isVisible
    );
  });

  return (
    <main id="dn-updates">
      <style>{`
        #dn-updates {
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
            var(--dn-bg);
          font-family: "DM Sans", sans-serif;
        }

        #dn-updates * {
          box-sizing: border-box;
        }

        #dn-updates .dn-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        #dn-updates .dn-topbar {
          min-height: 76px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          border-bottom: 1px solid var(--dn-line);
        }

        #dn-updates .dn-back {
          color: #c8e4e6;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
        }

        #dn-updates .dn-back:hover {
          color: var(--dn-cyan);
        }

        #dn-updates .dn-brand {
          color: #a5c2c6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-align: right;
        }

        #dn-updates .dn-hero {
          max-width: 760px;
          padding: 72px 0 42px;
        }

        #dn-updates .dn-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 19px;
          color: #79d7d1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        #dn-updates .dn-eyebrow::before {
          content: "";
          width: 23px;
          height: 2px;
          border-radius: 5px;
          background: var(--dn-cyan);
        }

        #dn-updates .dn-hero h1 {
          margin: 0;
          color: #f1ffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(38px, 7vw, 65px);
          line-height: 1.13;
          letter-spacing: -.055em;
        }

        #dn-updates .dn-hero h1 span {
          color: var(--dn-cyan);
        }

        #dn-updates .dn-hero p {
          max-width: 590px;
          margin: 18px 0 0;
          color: var(--dn-muted);
          font-size: 14px;
          line-height: 1.9;
        }

        #dn-updates .dn-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 0 0 17px;
        }

        #dn-updates .dn-section-heading h2 {
          margin: 0;
          color: #dff7f6;
          font-family: "Space Grotesk", sans-serif;
          font-size: 17px;
        }

        #dn-updates .dn-count {
          color: #82b9ba;
          font-size: 11px;
          font-weight: 700;
        }

        #dn-updates .dn-list {
          display: grid;
          gap: 16px;
          padding-bottom: 30px;
        }

        #dn-updates .dn-card {
          min-width: 0;
          padding: 25px;
          border: 1px solid var(--dn-line);
          border-radius: 15px;
          background: linear-gradient(135deg, rgba(12,43,55,.94), rgba(6,25,35,.96));
          transition: border-color .2s ease;
        }

        #dn-updates .dn-card:hover {
          border-color: rgba(56,223,245,.36);
        }

        #dn-updates .dn-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        #dn-updates .dn-number {
          color: #70d3ca;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .15em;
        }

        #dn-updates .dn-type {
          display: inline-flex;
          align-items: center;
          min-height: 27px;
          padding: 5px 10px;
          border: 1px solid rgba(56,223,245,.22);
          border-radius: 30px;
          background: rgba(56,223,245,.06);
          color: #a8edf1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .08em;
        }

        #dn-updates .dn-card h2 {
          margin: 19px 0 9px;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 22px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        #dn-updates .dn-date {
          display: block;
          color: #70cfc4;
          font-size: 11px;
          line-height: 1.6;
        }

        #dn-updates .dn-description {
          margin: 16px 0 0;
          color: var(--dn-muted);
          font-size: 13px;
          line-height: 1.95;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        #dn-updates .dn-product {
          display: inline-flex;
          align-items: center;
          margin-top: 17px;
          padding: 9px 12px;
          border: 1px solid rgba(56,223,245,.23);
          border-radius: 8px;
          background: rgba(56,223,245,.06);
          color: #a8edf1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        #dn-updates .dn-product:hover {
          background: rgba(56,223,245,.13);
        }

        #dn-updates .dn-empty {
          min-height: 245px;
          padding: 38px 22px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 1px dashed rgba(56,223,245,.28);
          border-radius: 16px;
          background: rgba(7,29,39,.75);
          text-align: center;
        }

        #dn-updates .dn-empty-icon {
          width: 54px;
          height: 54px;
          margin-bottom: 18px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 15px;
          background: rgba(56,223,245,.08);
          color: var(--dn-cyan);
          font-size: 23px;
        }

        #dn-updates .dn-empty h2 {
          margin: 0;
          color: #efffff;
          font-family: "Space Grotesk", sans-serif;
          font-size: 23px;
          line-height: 1.35;
        }

        #dn-updates .dn-empty p {
          max-width: 440px;
          margin: 12px 0 0;
          color: var(--dn-muted);
          font-size: 13px;
          line-height: 1.9;
        }

        #dn-updates .dn-footer {
          min-height: 95px;
          margin-top: 48px;
          padding: 22px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          border-top: 1px solid var(--dn-line);
        }

        #dn-updates .dn-footer strong {
          color: #d8f5f4;
          font-family: "Space Grotesk", sans-serif;
          font-size: 11px;
          letter-spacing: .12em;
        }

        #dn-updates .dn-footer span {
          color: #78969b;
          font-size: 11px;
        }

        #dn-updates .dn-footer a {
          color: #79d7d1;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        @media(max-width: 600px) {
          #dn-updates {
            padding: 0 19px;
          }

          #dn-updates .dn-topbar {
            min-height: 66px;
          }

          #dn-updates .dn-brand {
            max-width: 58%;
            font-size: 9px;
            line-height: 1.6;
            letter-spacing: .1em;
          }

          #dn-updates .dn-hero {
            padding: 53px 0 32px;
          }

          #dn-updates .dn-hero p {
            margin-top: 14px;
            font-size: 13px;
          }

          #dn-updates .dn-section-heading h2 {
            font-size: 15px;
          }

          #dn-updates .dn-card {
            padding: 20px;
            border-radius: 13px;
          }

          #dn-updates .dn-card h2 {
            margin-top: 16px;
            font-size: 19px;
          }

          #dn-updates .dn-description {
            margin-top: 13px;
            font-size: 12px;
            line-height: 1.9;
          }

          #dn-updates .dn-empty {
            min-height: 225px;
            padding: 30px 18px;
          }

          #dn-updates .dn-empty h2 {
            font-size: 20px;
          }

          #dn-updates .dn-empty p {
            font-size: 12px;
          }

          #dn-updates .dn-footer {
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
          <div className="dn-eyebrow">
            DIMENSION NEXUS / WHAT'S NEW
          </div>

          <h1>
            Latest <span>Updates.</span>
          </h1>

          <p>
            Follow our journey. Explore official announcements,
            product news and important updates from DIMENSION NEXUS.
          </p>
        </header>

        <section aria-label="Latest announcements">
          <div className="dn-section-heading">
            <h2>Latest Announcements</h2>
            <span className="dn-count">
              {visibleAnnouncements.length}{" "}
              {visibleAnnouncements.length === 1 ? "UPDATE" : "UPDATES"}
            </span>
          </div>

          <div className="dn-list">
            {visibleAnnouncements.length === 0 ? (
              <div className="dn-empty">
                <div className="dn-empty-icon" aria-hidden="true">
                  ◷
                </div>
                <h2>No Updates Available</h2>
                <p>
                  New announcements will appear here when they
                  are published by the DIMENSION NEXUS team.
                </p>
              </div>
            ) : (
              visibleAnnouncements.map((item, index) => (
                <article className="dn-card" key={item.id}>
                  <div className="dn-card-top">
                    <span className="dn-number">
                      UPDATE / {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="dn-type">
                      {getTypeLabel(item.type)}
                    </span>
                  </div>

                  <h2>{item.title}</h2>

                  <time className="dn-date">
                    {formatDate(item.startsAt || item.createdAt)}
                  </time>

                  <p className="dn-description">
                    {item.description}
                  </p>

                  {!item.isGlobal && item.products
                    .filter(({ product }) =>
                      product.publishStatus === "published" &&
                      product.isVisible
                    )
                    .map(({ product }) => (
                      <Link
                        key={product.slug}
                        className="dn-product"
                        href={`/products/${encodeURIComponent(product.slug)}`}
                      >
                        Related Product: {product.name}
                      </Link>
                    ))}
                </article>
              ))
            )}
          </div>
        </section>

        <footer className="dn-footer">
          <strong>DIMENSION NEXUS</strong>
          <span>Innovating Beyond Dimensions.</span>
          <Link href="/">Home</Link>
        </footer>
      </div>
    </main>
  );
}
