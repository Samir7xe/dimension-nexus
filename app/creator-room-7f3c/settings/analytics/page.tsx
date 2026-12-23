
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

function number(value: number) {
  return value.toLocaleString("en-IN");
}

function dateLabel(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function StatCard({
  label,
  value,
  detail,
  accent = "cyan",
}: {
  label: string;
  value: number;
  detail: string;
  accent?: "cyan" | "green" | "blue" | "gold";
}) {
  return (
    <article className={`stat-card accent-${accent}`}>
      <span>{label}</span>
      <strong>{number(value)}</strong>
      <small>{detail}</small>
    </article>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

export default async function AnalyticsPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY);

  const [
    totalPageViews,
    weeklyPageViews,
    monthlyPageViews,
    totalProductViews,
    weeklyProductViews,
    monthlyProductViews,
    totalVisitors,
    weeklyVisitors,
    monthlyVisitors,
    totalShopClicks,
    weeklyShopClicks,
    monthlyShopClicks,
    totalApkDownloads,
    weeklyApkDownloads,
    monthlyApkDownloads,
    totalPlayStoreClicks,
    weeklyPlayStoreClicks,
    monthlyPlayStoreClicks,
    recentEvents,
    recentShopClicks,
    recentDownloads,
    popularPaths,
    productViewGroups,
    wishlistGroups,
    fashionLikeGroups,
    shopClickGroups,
    apkDownloadGroups,
    playStoreGroups,
  ] = await Promise.all([
    prisma.analyticsEvent.count({
      where: { eventName: "PAGE_VIEW" },
    }),
    prisma.analyticsEvent.count({
      where: {
        eventName: "PAGE_VIEW",
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.analyticsEvent.count({
      where: {
        eventName: "PAGE_VIEW",
        createdAt: { gte: thirtyDaysAgo },
      },
    }),

    prisma.productView.count(),
    prisma.productView.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.productView.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),

    prisma.analyticsEvent.findMany({
      where: { visitorId: { not: null } },
      distinct: ["visitorId"],
      select: { visitorId: true },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        visitorId: { not: null },
        createdAt: { gte: sevenDaysAgo },
      },
      distinct: ["visitorId"],
      select: { visitorId: true },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        visitorId: { not: null },
        createdAt: { gte: thirtyDaysAgo },
      },
      distinct: ["visitorId"],
      select: { visitorId: true },
    }),

    prisma.fashionGoClick.count(),
    prisma.fashionGoClick.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.fashionGoClick.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "APK_DOWNLOAD" },
    }),
    prisma.downloadEvent.count({
      where: {
        eventType: "APK_DOWNLOAD",
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.downloadEvent.count({
      where: {
        eventType: "APK_DOWNLOAD",
        createdAt: { gte: thirtyDaysAgo },
      },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "PLAY_STORE_CLICK" },
    }),
    prisma.downloadEvent.count({
      where: {
        eventType: "PLAY_STORE_CLICK",
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.downloadEvent.count({
      where: {
        eventType: "PLAY_STORE_CLICK",
        createdAt: { gte: thirtyDaysAgo },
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

    prisma.fashionGoClick.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        createdAt: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),

    prisma.downloadEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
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
        eventName: "PAGE_VIEW",
        createdAt: { gte: thirtyDaysAgo },
        path: { not: null },
      },
      _count: { _all: true },
    }),

    prisma.productView.groupBy({
      by: ["productId"],
      _count: { _all: true },
    }),

    prisma.productWishlist.groupBy({
      by: ["productId"],
      _count: { _all: true },
    }),

    prisma.fashionProductLike.groupBy({
      by: ["productId"],
      _count: { _all: true },
    }),

    prisma.fashionGoClick.groupBy({
      by: ["productId"],
      _count: { _all: true },
    }),

    prisma.downloadEvent.groupBy({
      by: ["productId"],
      where: { eventType: "APK_DOWNLOAD" },
      _count: { _all: true },
    }),

    prisma.downloadEvent.groupBy({
      by: ["productId"],
      where: { eventType: "PLAY_STORE_CLICK" },
      _count: { _all: true },
    }),
  ]);

  const productIds = Array.from(
    new Set([
      ...productViewGroups.map((item) => item.productId),
      ...wishlistGroups.map((item) => item.productId),
      ...fashionLikeGroups.map((item) => item.productId),
      ...shopClickGroups.map((item) => item.productId),
      ...apkDownloadGroups.map((item) => item.productId),
      ...playStoreGroups.map((item) => item.productId),
    ])
  );

  const products = productIds.length
    ? await prisma.product.findMany({
        where: {
          id: { in: productIds },
          publishStatus: "published",
          isVisible: true,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          type: true,
        },
      })
    : [];

  const views = new Map(
    productViewGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const wishlists = new Map(
    wishlistGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const fashionLikes = new Map(
    fashionLikeGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const shopClicks = new Map(
    shopClickGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const apkDownloads = new Map(
    apkDownloadGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const playStoreClicks = new Map(
    playStoreGroups.map((item) => [
      item.productId,
      item._count._all,
    ])
  );

  const productPerformance = products.map((product) => ({
    ...product,
    views: views.get(product.id) ?? 0,
    likes:
      (wishlists.get(product.id) ?? 0) +
      (fashionLikes.get(product.id) ?? 0),
    clicks: shopClicks.get(product.id) ?? 0,
    downloads: apkDownloads.get(product.id) ?? 0,
    playStore: playStoreClicks.get(product.id) ?? 0,
  }));

  const maxViews = Math.max(
    1,
    ...productPerformance.map((item) => item.views)
  );

  const maxLikes = Math.max(
    1,
    ...productPerformance.map((item) => item.likes)
  );

  const maxClicks = Math.max(
    1,
    ...productPerformance.map((item) => item.clicks)
  );

  const popularProducts = productPerformance
    .map((product) => ({
      ...product,
      score:
        (
          product.views / maxViews +
          product.likes / maxLikes +
          product.clicks / maxClicks
        ) / 3,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const popularPages = popularPaths
    .filter((item) => item.path)
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 10);

  const maxPageViews = Math.max(
    1,
    ...popularPages.map((item) => item._count._all)
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Analytics"
      description="Website visitors, views, affiliate clicks and product performance."
    >
      <main className="analytics-page">
        <section className="analytics-hero">
          <span className="eyebrow">DIMENSION NEXUS / ANALYTICS</span>
          <h2>Performance Overview</h2>
          <p>
            Website traffic, visitor activity, product engagement এবং
            Fashion Shop Clicks-এর পরিসংখ্যান।
          </p>

          <div className="hero-meta">
            <span><i /> DATABASE ANALYTICS</span>
            <span>UPDATED {dateLabel(now)}</span>
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WEBSITE TRAFFIC</span>
              <h3>Visitor & Page Views</h3>
            </div>
            <span className="period-label">ALL TIME</span>
          </div>

          <div className="stats-grid">
            <StatCard
              label="UNIQUE VISITORS"
              value={totalVisitors.length}
              detail="Distinct recorded visitor IDs"
              accent="cyan"
            />
            <StatCard
              label="TOTAL PAGE VIEWS"
              value={totalPageViews}
              detail="Recorded PAGE_VIEW events"
              accent="blue"
            />
            <StatCard
              label="PRODUCT VIEWS"
              value={totalProductViews}
              detail="Recorded ProductView records"
              accent="green"
            />
            <StatCard
              label="FASHION SHOP CLICKS"
              value={totalShopClicks}
              detail="Fashion affiliate redirect clicks"
              accent="gold"
            />
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECENT PERFORMANCE</span>
              <h3>Last 7 Days</h3>
            </div>
            <span className="period-label">7 DAYS</span>
          </div>

          <div className="stats-grid">
            <StatCard
              label="UNIQUE VISITORS"
              value={weeklyVisitors.length}
              detail="Distinct visitor IDs"
            />
            <StatCard
              label="PAGE VIEWS"
              value={weeklyPageViews}
              detail="Website page view events"
              accent="blue"
            />
            <StatCard
              label="PRODUCT VIEWS"
              value={weeklyProductViews}
              detail="ProductView records"
              accent="green"
            />
            <StatCard
              label="SHOP CLICKS"
              value={weeklyShopClicks}
              detail="Fashion affiliate clicks"
              accent="gold"
            />
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MONTHLY PERFORMANCE</span>
              <h3>Last 30 Days</h3>
            </div>
            <span className="period-label">30 DAYS</span>
          </div>

          <div className="stats-grid">
            <StatCard
              label="UNIQUE VISITORS"
              value={monthlyVisitors.length}
              detail="Distinct visitor IDs"
            />
            <StatCard
              label="PAGE VIEWS"
              value={monthlyPageViews}
              detail="Website page view events"
              accent="blue"
            />
            <StatCard
              label="PRODUCT VIEWS"
              value={monthlyProductViews}
              detail="ProductView records"
              accent="green"
            />
            <StatCard
              label="SHOP CLICKS"
              value={monthlyShopClicks}
              detail="Fashion affiliate clicks"
              accent="gold"
            />
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PRODUCT ENGAGEMENT</span>
              <h3>Popular Products</h3>
              <p>
                Views, Likes এবং Shop Clicks সমান গুরুত্ব দিয়ে
                normalized performance score নির্ধারণ করা হয়েছে।
              </p>
            </div>
          </div>

          {popularProducts.length === 0 ? (
            <EmptyState>
              এখনো Product Performance-এর কোনো রেকর্ড নেই।
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>VIEWS</th>
                    <th>LIKES</th>
                    <th>SHOP CLICKS</th>
                    <th>APK DOWNLOADS</th>
                    <th>PLAY STORE</th>
                    <th>SCORE</th>
                  </tr>
                </thead>

                <tbody>
                  {popularProducts.map((product, index) => (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          <b>{String(index + 1).padStart(2, "0")}</b>
                          <div>
                            <strong>{product.name}</strong>
                            <small>
                              {product.type.replaceAll("_", " ")}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>{number(product.views)}</td>
                      <td>{number(product.likes)}</td>
                      <td>{number(product.clicks)}</td>
                      <td>{number(product.downloads)}</td>
                      <td>{number(product.playStore)}</td>

                      <td>
                        <div className="score-cell">
                          <strong>
                            {(product.score * 100).toFixed(1)}
                          </strong>
                          <div className="score-track">
                            <i
                              style={{
                                width: `${product.score * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="method-note">
            Score = (Normalized Views + Normalized Likes +
            Normalized Shop Clicks) ÷ 3. Downloads আলাদা
            পরিসংখ্যান; Popular Products score-এ যোগ করা হয় না।
          </p>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PAGE PERFORMANCE</span>
              <h3>Popular Pages</h3>
              <p>গত ৩০ দিনের PAGE_VIEW event অনুযায়ী।</p>
            </div>
          </div>

          {popularPages.length === 0 ? (
            <EmptyState>এখনো কোনো Page View রেকর্ড হয়নি।</EmptyState>
          ) : (
            <div className="rank-list">
              {popularPages.map((item, index) => {
                const count = item._count._all;
                const width = (count / maxPageViews) * 100;

                return (
                  <article className="rank-item" key={item.path}>
                    <div className="rank-top">
                      <span className="rank-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <strong>{item.path}</strong>
                      <b>{number(count)}</b>
                    </div>

                    <div className="rank-track">
                      <i style={{ width: `${width}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">DOWNLOAD PERFORMANCE</span>
              <h3>Product Downloads</h3>
              <p>APK download এবং Play Store redirect records।</p>
            </div>
            <span className="period-label">ALL TIME</span>
          </div>

          <div className="stats-grid">
            <StatCard
              label="APK DOWNLOADS"
              value={totalApkDownloads}
              detail="Recorded APK download events"
              accent="green"
            />
            <StatCard
              label="PLAY STORE CLICKS"
              value={totalPlayStoreClicks}
              detail="Redirect clicks, not confirmed installs"
              accent="blue"
            />
            <StatCard
              label="7-DAY APK DOWNLOADS"
              value={weeklyApkDownloads}
              detail="APK downloads in the last 7 days"
              accent="green"
            />
            <StatCard
              label="7-DAY PLAY STORE CLICKS"
              value={weeklyPlayStoreClicks}
              detail="Play Store clicks in the last 7 days"
              accent="blue"
            />
          </div>

          <div className="stats-grid two monthly-download-grid">
            <StatCard
              label="30-DAY APK DOWNLOADS"
              value={monthlyApkDownloads}
              detail="APK downloads in the last 30 days"
              accent="green"
            />
            <StatCard
              label="30-DAY PLAY STORE CLICKS"
              value={monthlyPlayStoreClicks}
              detail="Play Store clicks in the last 30 days"
              accent="blue"
            />
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">AFFILIATE ACTIVITY</span>
              <h3>Recent Shop Clicks</h3>
              <p>সর্বশেষ ১৫টি Fashion affiliate redirect record।</p>
            </div>
          </div>

          {recentShopClicks.length === 0 ? (
            <EmptyState>
              এখনো কোনো Fashion Shop Click রেকর্ড হয়নি।
            </EmptyState>
          ) : (
            <div className="activity-list">
              {recentShopClicks.map((click) => (
                <article key={click.id}>
                  <span className="activity-icon">↗</span>
                  <div>
                    <strong>{click.product.name}</strong>
                    <small>{click.product.slug}</small>
                    <time>{dateLabel(click.createdAt)}</time>
                  </div>
                  <span className="activity-tag">SHOP CLICK</span>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">DOWNLOAD ACTIVITY</span>
              <h3>Recent Downloads & Redirects</h3>
              <p>সর্বশেষ ১৫টি APK ও Play Store event।</p>
            </div>
          </div>

          {recentDownloads.length === 0 ? (
            <EmptyState>
              এখনো কোনো Download বা Play Store event পাওয়া যায়নি।
            </EmptyState>
          ) : (
            <div className="activity-list">
              {recentDownloads.map((event) => (
                <article key={event.id}>
                  <span className="activity-icon">
                    {event.eventType === "APK_DOWNLOAD" ? "↓" : "↗"}
                  </span>
                  <div>
                    <strong>{event.product.name}</strong>
                    <small>{event.product.slug}</small>
                    <time>
                      {event.eventType === "APK_DOWNLOAD"
                        ? "APK DOWNLOAD"
                        : "PLAY STORE CLICK"}{" "}
                      · {dateLabel(event.createdAt)}
                    </time>
                  </div>
                  <span className="activity-tag">
                    {event.eventType === "APK_DOWNLOAD" ? "DOWNLOAD" : "STORE"}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TRACKING LOG</span>
              <h3>Recent Website Events</h3>
              <p>সর্বশেষ ২০টি Analytics Event।</p>
            </div>
          </div>

          {recentEvents.length === 0 ? (
            <EmptyState>এখনো কোনো Website Event পাওয়া যায়নি।</EmptyState>
          ) : (
            <div className="activity-list">
              {recentEvents.map((event) => (
                <article key={event.id}>
                  <span className="activity-icon">•</span>
                  <div>
                    <strong>{event.eventName}</strong>
                    <small>{event.path || "Path not recorded"}</small>
                    <time>
                      {event.deviceType || "Unknown device"} ·{" "}
                      {event.country || "Unknown country"} ·{" "}
                      {dateLabel(event.createdAt)}
                    </time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="data-note">
          <strong>Analytics Data Notes</strong>
          <p>
            Unique Visitors কেবল visitor ID-সহ AnalyticsEvent থেকে
            গণনা করা হয়। একই ব্যক্তি একাধিক browser বা device ব্যবহার
            করলে একাধিক visitor হিসেবে গণনা হতে পারে।
          </p>
          <p>
            Product Views ProductView table থেকে, Fashion Shop Clicks
            FashionGoClick table থেকে এবং APK ও Play Store activity
            DownloadEvent table থেকে গণনা করা হয়।
          </p>
          <p>
            Popular Products ranking-এ Views, Likes এবং Shop Clicks
            সমান normalized weight পায়। Downloads আলাদা metric হিসেবে
            দেখানো হয়। Play Store Click মানেই App Install নয়।
          </p>
          <p>
            Analytics-এর কোনো tracking integration event তৈরি না করলে
            সংশ্লিষ্ট পরিসংখ্যান শূন্য বা অসম্পূর্ণ দেখাতে পারে।
          </p>
        </section>
      </main>

      <style>{`
        .analytics-page {
          --a-bg: var(--bg, #04131b);
          --a-panel: var(--panel, #0a2631);
          --a-card: var(--surface-card, var(--panel, #0a2631));
          --a-text: var(--text, #f0fbfa);
          --a-muted: var(--muted, #9bb4b9);
          --a-line: var(--line, rgba(169,220,220,.14));
          --a-cyan: var(--cyan, #38dff5);
          width: 100%;
          max-width: 1160px;
          margin: 0 auto;
          padding-bottom: 35px;
          color: var(--a-text);
        }

        .analytics-hero {
          padding: 25px;
          border: 1px solid var(--a-line);
          border-radius: 18px;
          background:
            radial-gradient(ellipse at 90% 0%, rgba(56,223,245,.13), transparent 40%),
            radial-gradient(ellipse at 5% 100%, rgba(255,207,91,.08), transparent 40%),
            var(--a-panel);
        }

        .eyebrow {
          color: var(--a-cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .analytics-hero h2 {
          margin: 12px 0 7px;
          font-size: clamp(24px, 4vw, 33px);
          font-weight: 850;
          letter-spacing: -.7px;
        }

        .analytics-hero p,
        .section-heading p {
          margin: 0;
          color: var(--a-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-meta {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 10px;
          margin-top: 22px;
          padding-top: 14px;
          border-top: 1px solid var(--a-line);
          color: var(--a-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-meta span:first-child {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .hero-meta i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4ce3a0;
          box-shadow: 0 0 10px #4ce3a0;
        }

        .section {
          margin-top: 27px;
        }

        .section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 13px;
        }

        .section-heading h3 {
          margin: 5px 0;
          font-size: 17px;
          font-weight: 850;
        }

        .period-label {
          padding: 6px 9px;
          border: 1px solid var(--a-line);
          border-radius: 7px;
          color: var(--a-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .8px;
          white-space: nowrap;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .stats-grid.two {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .monthly-download-grid {
          margin-top: 10px;
        }

        .stat-card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 9px;
          padding: 16px;
          border: 1px solid var(--a-line);
          border-radius: 13px;
          background: var(--a-card);
        }

        .stat-card > span {
          color: var(--a-muted);
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .8px;
        }

        .stat-card > strong {
          overflow-wrap: anywhere;
          font-size: clamp(21px, 3vw, 28px);
          font-weight: 900;
          line-height: 1.1;
        }

        .stat-card > small {
          color: var(--a-muted);
          font-size: 9px;
          line-height: 1.5;
        }

        .accent-cyan > strong { color: var(--a-cyan); }
        .accent-green > strong { color: #37c98d; }
        .accent-blue > strong { color: #4b9df3; }
        .accent-gold > strong { color: #d8a947; }

        .table-wrap {
          overflow-x: auto;
          border: 1px solid var(--a-line);
          border-radius: 13px;
          background: var(--a-card);
        }

        .table-wrap table {
          width: 100%;
          min-width: 850px;
          border-collapse: collapse;
          text-align: left;
        }

        .table-wrap th {
          padding: 13px 14px;
          border-bottom: 1px solid var(--a-line);
          color: var(--a-muted);
          font-size: 8px;
          letter-spacing: .8px;
          white-space: nowrap;
        }

        .table-wrap td {
          padding: 13px 14px;
          border-bottom: 1px solid var(--a-line);
          font-size: 11px;
          white-space: nowrap;
        }

        .table-wrap tbody tr:last-child td {
          border-bottom: 0;
        }

        .product-cell {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 180px;
        }

        .product-cell > b,
        .rank-number {
          color: var(--a-cyan);
          font-size: 10px;
        }

        .product-cell div {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .product-cell strong {
          overflow: hidden;
          max-width: 220px;
          color: var(--a-text);
          text-overflow: ellipsis;
        }

        .product-cell small {
          color: var(--a-muted);
          font-size: 8px;
        }

        .score-cell {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .score-cell > strong {
          min-width: 38px;
          color: var(--a-cyan);
        }

        .score-track,
        .rank-track {
          overflow: hidden;
          height: 5px;
          border-radius: 9px;
          background: var(--a-line);
        }

        .score-track {
          width: 65px;
        }

        .score-track i,
        .rank-track i {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #38dff5, #168fbd, #4ce3a0);
        }

        .method-note {
          margin: 10px 0 0;
          color: var(--a-muted);
          font-size: 9px;
          line-height: 1.7;
        }

        .rank-list,
        .activity-list {
          display: grid;
          gap: 9px;
        }

        .rank-item,
        .activity-list article {
          padding: 13px 15px;
          border: 1px solid var(--a-line);
          border-radius: 11px;
          background: var(--a-card);
        }

        .rank-top {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }

        .rank-top strong {
          overflow-wrap: anywhere;
          flex: 1;
          color: var(--a-text);
          font-size: 10px;
        }

        .rank-top > b {
          color: var(--a-cyan);
          font-size: 11px;
        }

        .rank-track {
          width: 100%;
        }

        .activity-list article {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .activity-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border: 1px solid var(--a-line);
          border-radius: 10px;
          color: var(--a-cyan);
          font-size: 18px;
        }

        .activity-list article > div {
          display: grid;
          flex: 1;
          gap: 4px;
          min-width: 0;
        }

        .activity-list strong {
          overflow: hidden;
          color: var(--a-text);
          font-size: 11px;
          text-overflow: ellipsis;
        }

        .activity-list small,
        .activity-list time {
          overflow-wrap: anywhere;
          color: var(--a-muted);
          font-size: 9px;
          line-height: 1.5;
        }

        .activity-tag {
          color: #d8a947;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .6px;
        }

        .empty-state {
          padding: 24px 15px;
          border: 1px dashed var(--a-line);
          border-radius: 12px;
          color: var(--a-muted);
          background: var(--a-card);
          text-align: center;
          font-size: 11px;
        }

        .data-note {
          margin-top: 25px;
          padding: 16px;
          border: 1px solid var(--a-line);
          border-radius: 12px;
          background: var(--a-panel);
        }

        .data-note strong {
          color: var(--a-cyan);
          font-size: 11px;
        }

        .data-note p {
          margin: 8px 0 0;
          color: var(--a-muted);
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 850px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .analytics-hero {
            padding: 19px;
          }

          .stats-grid {
            gap: 8px;
          }

          .stat-card {
            padding: 13px;
          }

          .stat-card > span {
            font-size: 7px;
          }

          .stat-card > small {
            font-size: 8px;
          }

          .section {
            margin-top: 23px;
          }

          .section-heading h3 {
            font-size: 15px;
          }

          .activity-tag {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .analytics-page * {
            scroll-behavior: auto !important;
            transition: none !important;
          }
        }
      `}</style>
    </AdminShell>
  );
}
