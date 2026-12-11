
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
      product: {
        select: {
          name: true,
          slug: true,
          publishStatus: true,
          isVisible: true,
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

    return Boolean(
      item.product &&
      item.product.publishStatus === "published" &&
      item.product.isVisible
    );
  });

  return (
    <main className="updates-page">
      <style>{`
        .updates-page {
          min-height: 100vh;
          padding: 35px 7% 25px;
          color: #eaf8f7;
          background: #06131b;
          font-family: Arial, sans-serif;
        }
        .updates-page a { color: inherit; text-decoration: none; }
        .updates-back { color: #72d9ca !important; font-size: 14px; }
        .updates-heading { max-width: 760px; margin: 90px auto 55px; }
        .updates-eyebrow {
          color: #67cfc0; font-size: 11px;
          letter-spacing: .22em; font-weight: 700;
        }
        .updates-heading h1 {
          font-size: clamp(42px, 8vw, 76px);
          letter-spacing: -.06em; margin: 18px 0;
        }
        .updates-heading h1 span {
          background: linear-gradient(100deg,#55d7d0,#39a9a5,#66d99d);
          color: transparent; background-clip: text;
        }
        .updates-heading p {
          color: #91aab1; line-height: 1.8; max-width: 540px;
        }
        .updates-list { max-width: 850px; margin: auto; }
        .update-card {
          position: relative; padding: 28px;
          margin-bottom: 18px; border: 1px solid #1d3b43;
          border-radius: 18px; background: #0b2029;
        }
        .update-top {
          display: flex; justify-content: space-between;
          gap: 15px; align-items: center; flex-wrap: wrap;
        }
        .update-number {
          color: #5ed1c5; font-size: 12px;
          letter-spacing: .15em;
        }
        .update-status {
          color: #80d9b3; border: 1px solid #285c52;
          border-radius: 30px; padding: 7px 11px;
          font-size: 9px; letter-spacing: .1em;
        }
        .update-card h2 { font-size: 23px; margin: 24px 0 10px; }
        .update-date { color: #65c7bd; font-size: 12px; }
        .update-card p {
          color: #91aab1; line-height: 1.8; font-size: 14px;
          white-space: pre-wrap;
        }
        .update-product {
          display: inline-block; margin-top: 8px;
          color: #72d9ca !important; font-size: 12px;
        }
        .updates-empty {
          padding: 38px 24px; text-align: center;
          border: 1px solid #1d3b43; border-radius: 18px;
          background: #0b2029;
        }
        .updates-empty h2 { margin: 0 0 12px; font-size: 21px; }
        .updates-empty p {
          color: #91aab1; line-height: 1.8; font-size: 14px;
        }
        .updates-footer {
          max-width: 850px; margin: 70px auto 0;
          padding-top: 22px; border-top: 1px solid #1d3b43;
          color: #79949c; font-size: 12px;
          display: flex; justify-content: space-between; gap: 12px;
          flex-wrap: wrap;
        }
        .updates-footer strong { color: #68d4c7; }
        @media(max-width:600px) {
          .updates-page { padding: 25px 5% 20px; }
          .updates-heading { margin: 75px auto 40px; }
          .update-card { padding: 21px; }
        }
      `}</style>

      <Link className="updates-back" href="/">
        Back to Home
      </Link>

      <header className="updates-heading">
        <span className="updates-eyebrow">
          DIMENSION NEXUS / WHAT'S NEW
        </span>

        <h1>
          Latest <span>Updates.</span>
        </h1>

        <p>
          Follow our journey. Explore official announcements,
          product news and important updates from DIMENSION NEXUS.
        </p>
      </header>

      <section className="updates-list">
        {visibleAnnouncements.length === 0 ? (
          <div className="updates-empty">
            <h2>No Updates Available</h2>
            <p>
              New announcements will appear here when they are
              published by the DIMENSION NEXUS team.
            </p>
          </div>
        ) : (
          visibleAnnouncements.map((item, index) => (
            <article className="update-card" key={item.id}>
              <div className="update-top">
                <span className="update-number">
                  UPDATE / {String(index + 1).padStart(2, "0")}
                </span>

                <span className="update-status">
                  {getTypeLabel(item.type)}
                </span>
              </div>

              <h2>{item.title}</h2>

              <span className="update-date">
                {formatDate(item.startsAt || item.createdAt)}
              </span>

              <p>{item.description}</p>

              {!item.isGlobal && item.product && (
                <Link
                  className="update-product"
                  href={`/products/${encodeURIComponent(item.product.slug)}`}
                >
                  Related product: {item.product.name}
                </Link>
              )}
            </article>
          ))
        )}
      </section>

      <footer className="updates-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Innovating Beyond Dimensions.</span>
        <Link href="/">Home</Link>
      </footer>
    </main>
  );
}
