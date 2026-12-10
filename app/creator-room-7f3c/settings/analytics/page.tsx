
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function formatNumber(value: number) {
  return value.toLocaleString("en-IN");
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function AnalyticsPage() {
  await requireAdmin();

  const now = new Date();

  const sevenDaysAgo = new Date(
    now.getTime() - 7 * 24 * 60 * 60 * 1000
  );

  const thirtyDaysAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000
  );

  const [
    totalAnalytics,
    weeklyAnalytics,
    monthlyAnalytics,
    totalApkDownloads,
    totalPlayStoreClicks,
    weeklyApkDownloads,
    weeklyPlayStoreClicks,
    recentEvents,
    recentDownloads,
    popularPaths,
    popularProducts,
  ] = await Promise.all([
    prisma.analyticsEvent.count(),

    prisma.analyticsEvent.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),

    prisma.analyticsEvent.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "APK_DOWNLOAD" },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "PLAY_STORE_CLICK" },
    }),

    prisma.downloadEvent.count({
      where: {
        eventType: "APK_DOWNLOAD",
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.downloadEvent.count({
      where: {
        eventType: "PLAY_STORE_CLICK",
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.analyticsEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        eventName: true,
        path: true,
        deviceType: true,
        country: true,
        createdAt: true,
      },
    }),

    prisma.downloadEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        eventType: true,
        createdAt: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),

    prisma.analyticsEvent.groupBy({
      by: ["path"],
      where: {
        createdAt: { gte: thirtyDaysAgo },
        path: { not: null },
      },
      _count: { _all: true },
      orderBy: {
        _count: { path: "desc" },
      },
      take: 10,
    }),

    prisma.downloadEvent.groupBy({
      by: ["productId"],
      where: {
        createdAt: { gte: thirtyDaysAgo },
      },
      _count: { _all: true },
      orderBy: {
        _count: { productId: "desc" },
      },
      take: 10,
    }),
  ]);

  const productIds = popularProducts.map(
    (item) => item.productId
  );

  const productRecords = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: {
          id: true,
          name: true,
        },
      })
    : [];

  const productNames = new Map(
    productRecords.map((product) => [
      product.id,
      product.name,
    ])
  );

  return (
    <AdminShell
      activeGroup="settings"
      title="Analytics & Statistics"
      description="Review recorded website activity and product download events."
    >
      <main className="analytics-page">
        <section className="hero">
          <span className="eyebrow">
            PLATFORM ANALYTICS
          </span>

          <h2>Performance Overview</h2>

          <p>
            ডেটাবেসে সংরক্ষিত প্রকৃত Activity এবং Download
            Records-এর ভিত্তিতে এই পরিসংখ্যান দেখানো হচ্ছে।
          </p>

          <div className="hero-stats">
            <div>
              <strong>{formatNumber(totalAnalytics)}</strong>
              <span>Total Website Events</span>
            </div>

            <div>
              <strong>{formatNumber(weeklyAnalytics)}</strong>
              <span>Events · Last 7 Days</span>
            </div>

            <div>
              <strong>{formatNumber(monthlyAnalytics)}</strong>
              <span>Events · Last 30 Days</span>
            </div>
          </div>
        </section>

        <section className="download-section">
          <div className="section-heading">
            <span className="eyebrow">
              PRODUCT DOWNLOAD ANALYTICS
            </span>

            <h2>Download Activity</h2>

            <p>
              APK Download এবং Play Store Click আলাদাভাবে
              গণনা করা হচ্ছে।
            </p>
          </div>

          <div className="download-grid">
            <article className="download-card apk">
              <span>APK DOWNLOADS</span>

              <strong>
                {formatNumber(totalApkDownloads)}
              </strong>

              <small>
                Last 7 days: {formatNumber(weeklyApkDownloads)}
              </small>
            </article>

            <article className="download-card play">
              <span>PLAY STORE CLICKS</span>

              <strong>
                {formatNumber(totalPlayStoreClicks)}
              </strong>

              <small>
                Last 7 days: {formatNumber(weeklyPlayStoreClicks)}
              </small>
            </article>
          </div>

          <div className="info-note">
            Play Store Click মানে ব্যবহারকারী Play Store
            লিংকে ক্লিক করেছেন। এটি App Install-এর প্রমাণ নয়।
            Install সংখ্যা এই সিস্টেম থেকে অনুমান করা হয় না।
          </div>
        </section>

        <section className="popular-section">
          <div className="section-heading">
            <span className="eyebrow">LAST 30 DAYS</span>

            <h2>Popular Pages</h2>

            <p>
              যেসব Page-এ সবচেয়ে বেশি Event রেকর্ড হয়েছে।
            </p>
          </div>

          {popularPaths.length === 0 ? (
            <div className="empty">
              এখনো কোনো Page Activity রেকর্ড হয়নি।
            </div>
          ) : (
            <div className="ranking-list">
              {popularPaths.map((item, index) => (
                <article
                  className="ranking-card"
                  key={item.path}
                >
                  <span className="rank">
                    #{index + 1}
                  </span>

                  <div className="ranking-info">
                    <strong>
                      {item.path || "Unknown Page"}
                    </strong>

                    <small>Recorded Events</small>
                  </div>

                  <b>
                    {formatNumber(item._count._all)}
                  </b>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="popular-section">
          <div className="section-heading">
            <span className="eyebrow">LAST 30 DAYS</span>

            <h2>Popular Products</h2>

            <p>
              APK Download এবং Play Store Click মিলিয়ে মোট Event।
            </p>
          </div>

          {popularProducts.length === 0 ? (
            <div className="empty">
              এখনো কোনো Product Download Event রেকর্ড হয়নি।
            </div>
          ) : (
            <div className="ranking-list">
              {popularProducts.map((item, index) => (
                <article
                  className="ranking-card"
                  key={item.productId}
                >
                  <span className="rank">
                    #{index + 1}
                  </span>

                  <div className="ranking-info">
                    <strong>
                      {productNames.get(item.productId) ||
                        "Unknown Product"}
                    </strong>

                    <small>Download / Click Events</small>
                  </div>

                  <b>
                    {formatNumber(item._count._all)}
                  </b>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="activity-section">
          <div className="section-heading">
            <span className="eyebrow">RECENT ACTIVITY</span>

            <h2>Website Events</h2>

            <p>সর্বশেষ ২০টি Analytics Event।</p>
          </div>

          {recentEvents.length === 0 ? (
            <div className="empty">
              এখনো কোনো Website Event পাওয়া যায়নি।
            </div>
          ) : (
            <div className="activity-list">
              {recentEvents.map((event) => (
                <article
                  className="activity-card"
                  key={event.id}
                >
                  <strong>{event.eventName}</strong>

                  <span>
                    {event.path || "Path not recorded"}
                  </span>

                  <div className="activity-meta">
                    <small>
                      {event.deviceType || "Device unknown"}
                    </small>

                    <small>
                      {event.country || "Country unknown"}
                    </small>
                  </div>

                  <time>{formatDate(event.createdAt)}</time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="activity-section">
          <div className="section-heading">
            <span className="eyebrow">
              RECENT PRODUCT EVENTS
            </span>

            <h2>Download History</h2>

            <p>সর্বশেষ ২০টি Product Event।</p>
          </div>

          {recentDownloads.length === 0 ? (
            <div className="empty">
              এখনো কোনো Download বা Play Store Click Event পাওয়া যায়নি।
            </div>
          ) : (
            <div className="activity-list">
              {recentDownloads.map((event) => (
                <article
                  className="activity-card"
                  key={event.id}
                >
                  <strong>{event.product.name}</strong>

                  <span>
                    {event.eventType === "APK_DOWNLOAD"
                      ? "APK Download"
                      : "Play Store Click"}
                  </span>

                  <time>{formatDate(event.createdAt)}</time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Analytics Data Limitations</strong>

          <p>
            এই Dashboard শুধু ডেটাবেসে ইতিমধ্যে রেকর্ড হওয়া
            Event দেখায়। Public Website-এ Analytics Tracking
            Integration, bot filtering, event deduplication
            এবং visitor/session tracking সম্পূর্ণভাবে চালু
            না হওয়া পর্যন্ত এই সংখ্যাগুলোকে পূর্ণাঙ্গ Traffic
            Report হিসেবে ধরা যাবে না। Website Event সংখ্যা
            Unique Visitor বা Page View-এর সমান নয়।
          </p>
        </section>
      </main>

      <style>{`
        .analytics-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .download-section,
        .popular-section,
        .activity-section,
        .notice {
          padding: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background: linear-gradient(125deg, #10243e, #0b182b);
          border-color: #24445d;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0;
          font-size: 20px;
        }

        .hero > p,
        .section-heading p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .hero-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 9px;
          margin-top: 20px;
        }

        .hero-stats > div {
          display: grid;
          gap: 6px;
          padding: 12px 9px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #0b192b;
        }

        .hero-stats strong {
          color: #22d3ee;
          font-size: 20px;
        }

        .hero-stats span {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.5;
        }

        .download-section,
        .popular-section,
        .activity-section {
          margin-top: 20px;
        }

        .section-heading {
          margin-bottom: 15px;
        }

        .section-heading h2 {
          margin-bottom: 5px;
        }

        .section-heading p {
          margin: 0;
        }

        .download-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .download-card {
          display: grid;
          gap: 8px;
          padding: 15px;
          border: 1px solid #286b5b;
          border-radius: 12px;
          background: #10372f;
        }

        .download-card > span {
          color: #8af0c9;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .download-card strong {
          color: #d8fff0;
          font-size: 25px;
        }

        .download-card small {
          color: #a7cdbf;
          font-size: 10px;
        }

        .download-card.play {
          border-color: #315b88;
          background: #102b48;
        }

        .download-card.play > span {
          color: #8dc5ff;
        }

        .download-card.play strong {
          color: #d9ecff;
        }

        .download-card.play small {
          color: #a4c4e3;
        }

        .info-note {
          margin-top: 13px;
          padding: 12px;
          border: 1px solid #6b5230;
          border-radius: 10px;
          background: #292317;
          color: #d2c2a5;
          font-size: 10px;
          line-height: 1.8;
        }

        .ranking-list,
        .activity-list {
          display: grid;
          gap: 10px;
        }

        .ranking-card {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 13px;
          border: 1px solid #263e57;
          border-radius: 11px;
          background: #09182a;
        }

        .rank {
          display: grid;
          flex-shrink: 0;
          place-items: center;
          width: 32px;
          height: 32px;
          border-radius: 9px;
          background: #10334a;
          color: #22d3ee;
          font-size: 11px;
          font-weight: 800;
        }

        .ranking-info {
          display: grid;
          flex: 1;
          min-width: 0;
          gap: 5px;
        }

        .ranking-info strong {
          overflow-wrap: anywhere;
          color: #e2efff;
          font-size: 12px;
        }

        .ranking-info small {
          color: #718ba6;
          font-size: 9px;
        }

        .ranking-card > b {
          color: #22d3ee;
          font-size: 14px;
        }

        .activity-card {
          display: grid;
          gap: 7px;
          padding: 14px;
          border: 1px solid #263e57;
          border-radius: 11px;
          background: #09182a;
        }

        .activity-card > strong {
          overflow-wrap: anywhere;
          color: #e2efff;
          font-size: 12px;
        }

        .activity-card > span {
          overflow-wrap: anywhere;
          color: #a4b8cd;
          font-size: 11px;
        }

        .activity-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .activity-meta small {
          color: #22d3ee;
          font-size: 9px;
        }

        .activity-card time {
          color: #718ba6;
          font-size: 10px;
        }

        .empty {
          padding: 20px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
          line-height: 1.7;
        }

        .notice {
          margin-top: 20px;
          border-color: #6b5230;
          background: #292317;
        }

        .notice strong {
          color: #f5c875;
          font-size: 11px;
        }

        .notice p {
          margin: 9px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 430px) {
          .hero,
          .download-section,
          .popular-section,
          .activity-section,
          .notice {
            padding: 15px;
          }

          .hero-stats {
            gap: 6px;
          }

          .hero-stats > div {
            padding: 10px 7px;
          }

          .hero-stats strong {
            font-size: 17px;
          }

          .hero-stats span {
            font-size: 8px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
