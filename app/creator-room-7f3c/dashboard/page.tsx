
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import AdminShell from "../admin-shell";

export const dynamic = "force-dynamic";

function number(value: number) {
  return value.toLocaleString("en-IN");
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

const quickLinks = [
  {
    title: "Products",
    icon: "▣",
    href: "/creator-room-7f3c/information/products",
    group: "INFORMATION",
  },
  {
    title: "Categories",
    icon: "▤",
    href: "/creator-room-7f3c/information/categories",
    group: "INFORMATION",
  },
  {
    title: "Fashion Collections",
    icon: "◇",
    href: "/creator-room-7f3c/information/fashion",
    group: "INFORMATION",
  },
  {
    title: "Color Gallery",
    icon: "▧",
    href: "/creator-room-7f3c/information/fashion/color-gallery",
    group: "INFORMATION",
  },
  {
    title: "Image Library",
    icon: "▧",
    href: "/creator-room-7f3c/information/media",
    group: "INFORMATION",
  },
  {
    title: "APK Manager",
    icon: "↓",
    href: "/creator-room-7f3c/information/apk-manager",
    group: "INFORMATION",
  },
  {
    title: "Website Content",
    icon: "▩",
    href: "/creator-room-7f3c/information/content",
    group: "INFORMATION",
  },
  {
    title: "Page Builder",
    icon: "▧",
    href: "/creator-room-7f3c/information/page-builder",
    group: "INFORMATION",
  },
  {
    title: "Analytics",
    icon: "▥",
    href: "/creator-room-7f3c/settings/analytics",
    group: "SETTINGS",
  },
  {
    title: "Security",
    icon: "⬡",
    href: "/creator-room-7f3c/settings/security",
    group: "SETTINGS",
  },
  {
    title: "Notifications",
    icon: "♧",
    href: "/creator-room-7f3c/settings/notifications",
    group: "SETTINGS",
  },
  {
    title: "Activity Logs",
    icon: "◷",
    href: "/creator-room-7f3c/settings/activity-logs",
    group: "SETTINGS",
  },
];

async function getDashboardData() {
  try {
    const now = new Date();

    const activeNotificationWhere = {
      isActive: true,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    };

    const [
      totalProducts,
      publishedProducts,
      draftProducts,
      totalViews,
      pendingReviews,
      pendingReports,
      recentActivities,
      recentAnalytics,
      totalFashionClicks,
      unreadNotifications,
      recentNotifications,
    ] = await Promise.all([
      prisma.product.count(),

      prisma.product.count({
        where: {
          publishStatus: "published",
          isVisible: true,
        },
      }),

      prisma.product.count({
        where: {
          publishStatus: "draft",
        },
      }),

      prisma.analyticsEvent.count({
        where: {
          eventName: "PRODUCT_VIEW",
        },
      }),

      prisma.productReview.count({
        where: {
          status: "PENDING",
        },
      }),

      prisma.productReport.count({
        where: {
          status: "PENDING",
        },
      }),

      prisma.activityLog.findMany({
        orderBy: {
          createdAt: "desc",
        },
        take: 6,
        select: {
          id: true,
          action: true,
          module: true,
          description: true,
          createdAt: true,
        },
      }),

      prisma.analyticsEvent.count(),

      prisma.fashionGoClick.count(),

      prisma.notification.count({
        where: {
          ...activeNotificationWhere,
          isRead: false,
        },
      }),

      prisma.notification.findMany({
        where: activeNotificationWhere,
        orderBy: {
          createdAt: "desc",
        },
        take: 4,
        select: {
          id: true,
          title: true,
          message: true,
          type: true,
          isRead: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      success: true as const,
      totalProducts,
      publishedProducts,
      draftProducts,
      totalViews,
      pendingReviews,
      pendingReports,
      recentActivities,
      recentAnalytics,
      totalFashionClicks,
      unreadNotifications,
      recentNotifications,
    };
  } catch (error) {
    console.error("Admin dashboard data loading failed:", error);

    return {
      success: false as const,
      totalProducts: 0,
      publishedProducts: 0,
      draftProducts: 0,
      totalViews: 0,
      pendingReviews: 0,
      pendingReports: 0,
      recentActivities: [],
      recentAnalytics: 0,
      totalFashionClicks: 0,
      unreadNotifications: 0,
      recentNotifications: [],
    };
  }
}

export default async function AdminDashboardPage() {
  // Never expose private dashboard information without an admin session.
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const data = await getDashboardData();

  const stats = [
    {
      title: "Total Products",
      value: data.totalProducts,
      icon: "▣",
      href: "/creator-room-7f3c/information/products",
    },
    {
      title: "Published",
      value: data.publishedProducts,
      icon: "✓",
      href: "/creator-room-7f3c/information/products",
    },
    {
      title: "Draft Products",
      value: data.draftProducts,
      icon: "◷",
      href: "/creator-room-7f3c/information/products",
    },
    {
      title: "Product Views",
      value: data.totalViews,
      icon: "◉",
      href: "/creator-room-7f3c/settings/analytics",
    },
  ];

  const pending = [
    {
      title: "Pending Reviews",
      value: data.pendingReviews,
      href: "/creator-room-7f3c/moderation",
      icon: "✎",
    },
    {
      title: "Pending Reports",
      value: data.pendingReports,
      href: "/creator-room-7f3c/moderation",
      icon: "⚑",
    },
    {
      title: "Draft Products",
      value: data.draftProducts,
      href: "/creator-room-7f3c/information/products",
      icon: "▤",
    },
    {
      title: "Unread Notifications",
      value: data.unreadNotifications,
      href: "/creator-room-7f3c/settings/notifications",
      icon: "♧",
    },
  ];

  return (
    <AdminShell
      activeGroup="home"
      title="Home"
      description="Dimension Nexus Admin Control Center."
    >
      <main className="dashboard">
        <section className="welcome">
          <div className="welcome-copy">
            <span className="eyebrow">ADMIN CONTROL CENTER</span>
            <h2>
              Welcome to your
              <span> Control Room.</span>
            </h2>
            <p>
              আপনার Website, Products এবং Administration
              এক জায়গা থেকে পরিচালনা করুন।
            </p>
            <span className="session">
              <i />
              PRIVATE ADMIN WORKSPACE
            </span>
          </div>

          <div className="brand-mark" aria-hidden="true">
            <span>N</span>
          </div>
        </section>

        {!data.success && (
          <div className="data-warning" role="alert">
            Dashboard-এর Database তথ্য এই মুহূর্তে লোড করা যায়নি।
            নিচের সংখ্যা দেখানো হচ্ছে না। পেজ Reload করে আবার চেষ্টা করুন।
          </div>
        )}

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LIVE DATABASE</span>
              <h2>Platform Overview</h2>
            </div>
            <span className="live-indicator">
              <i />
              {data.success ? "CONNECTED" : "UNAVAILABLE"}
            </span>
          </div>

          <div className="stats-grid">
            {stats.map((item) => (
              <Link
                href={item.href}
                className="stat-card"
                key={item.title}
              >
                <span className="stat-icon">{item.icon}</span>
                <span className="stat-title">{item.title}</span>
                <strong>
                  {data.success ? number(item.value) : "—"}
                </strong>
                <span className="stat-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ACTION REQUIRED</span>
              <h2>Pending Tasks</h2>
            </div>
          </div>

          <div className="pending-grid">
            {pending.map((item) => (
              <Link
                href={item.href}
                className="pending-card"
                key={item.title}
              >
                <span className="pending-icon">{item.icon}</span>
                <span className="pending-name">{item.title}</span>
                <strong>
                  {data.success ? number(item.value) : "—"}
                </strong>
                <span className="pending-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NOTIFICATION CENTER</span>
              <h2>Recent Notifications</h2>
            </div>

            <Link
              href="/creator-room-7f3c/settings/notifications"
              className="view-all"
            >
              Manage All ↗
            </Link>
          </div>

          {!data.success ? (
            <div className="empty-state">
              Notification তথ্য পাওয়া যাচ্ছে না।
            </div>
          ) : data.recentNotifications.length === 0 ? (
            <div className="empty-state">
              বর্তমানে কোনো Active Notification নেই।
            </div>
          ) : (
            <div className="notification-list">
              {data.recentNotifications.map((notification) => (
                <article
                  className={`notification-card ${
                    notification.isRead ? "notification-read" : "notification-unread"
                  }`}
                  key={notification.id}
                >
                  <div className="notification-top">
                    <span
                      className={`notification-type notification-type-${notification.type.toLowerCase()}`}
                    >
                      {notification.type}
                    </span>

                    <span className="notification-read-status">
                      {notification.isRead ? "READ" : "UNREAD"}
                    </span>
                  </div>

                  <strong className="notification-title">
                    {notification.title}
                  </strong>

                  <p className="notification-message">
                    {notification.message}
                  </p>

                  <time className="notification-date">
                    {formatDate(notification.createdAt)}
                  </time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">QUICK ACCESS</span>
              <h2>Administration Tools</h2>
            </div>
          </div>

          <div className="quick-grid">
            {quickLinks.map((item) => (
              <Link
                href={item.href}
                className="quick-card"
                key={item.href}
              >
                <span className="quick-icon">{item.icon}</span>
                <span className="quick-name">{item.title}</span>
                <span className="quick-group">{item.group}</span>
                <span className="quick-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">RECENT ACTIVITY</span>
              <h2>Admin Activity</h2>
            </div>
            <Link
              href="/creator-room-7f3c/settings/activity-logs"
              className="view-all"
            >
              View All ↗
            </Link>
          </div>

          {!data.success ? (
            <div className="empty-state">
              Activity তথ্য পাওয়া যাচ্ছে না।
            </div>
          ) : data.recentActivities.length === 0 ? (
            <div className="empty-state">
              এখনো কোনো Admin Activity সংরক্ষিত হয়নি।
            </div>
          ) : (
            <div className="activity-list">
              {data.recentActivities.map((activity) => (
                <article
                  className="activity-item"
                  key={activity.id}
                >
                  <span className="activity-icon">✓</span>
                  <div className="activity-content">
                    <strong>{activity.action}</strong>
                    <span>{activity.module}</span>
                    {activity.description && (
                      <p>{activity.description}</p>
                    )}
                    <time>{formatDate(activity.createdAt)}</time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="system-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SYSTEM INFORMATION</span>
              <h2>System Overview</h2>
            </div>
            <span className="system-icon">⌘</span>
          </div>

          <div className="system-grid">
            <div>
              <span>Analytics Events</span>
              <strong>
                {data.success ? number(data.recentAnalytics) : "—"}
              </strong>
            </div>
            <div>
              <span>Fashion Shop Clicks</span>
              <strong>
                {data.success ? number(data.totalFashionClicks) : "—"}
              </strong>
            </div>
          </div>

          <p className="system-note">
            এই তথ্যগুলো Database-এ সংরক্ষিত রেকর্ড থেকে নেওয়া।
            Fashion Shop Click মানে Affiliate Link-এ ক্লিক;
            এটি কোনো Purchase-এর প্রমাণ নয়।
          </p>
        </section>
      </main>

      <style>{`
        .dashboard {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: #edf5ff;
          padding-bottom: 28px;
        }

        .welcome {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: clamp(20px, 4vw, 32px);
          border: 1px solid #24516a;
          border-radius: 19px;
          background:
            radial-gradient(circle at 90% 20%, #d8b85c20, transparent 30%),
            radial-gradient(circle at 85% 75%, #16c8d329, transparent 35%),
            linear-gradient(125deg, #102b45, #09192c);
        }

        .welcome-copy {
          min-width: 0;
          max-width: 650px;
        }

        .eyebrow {
          color: #68dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .welcome h2 {
          margin: 12px 0 8px;
          font-size: clamp(23px, 4vw, 34px);
          line-height: 1.25;
          font-weight: 850;
        }

        .welcome h2 span {
          color: #72e5df;
        }

        .welcome p {
          margin: 0;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.8;
        }

        .session {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 18px;
          color: #a8bfd1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .session i,
        .live-indicator i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #57d9ad;
          box-shadow: 0 0 10px #57d9ad70;
        }

        .brand-mark {
          width: 105px;
          height: 105px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #4dcfd477;
          border-radius: 30px;
          background: linear-gradient(145deg, #16415a, #0a243c);
          box-shadow: 0 0 38px #21b9c31c;
        }

        .brand-mark span {
          color: #7be9df;
          font-size: 55px;
          font-weight: 900;
        }

        .section {
          margin-top: 28px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 13px;
        }

        .section-heading h2 {
          margin: 5px 0 0;
          color: #edf5ff;
          font-size: 18px;
          font-weight: 850;
        }

        .live-indicator {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #8faec0;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .8px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .stat-card {
          position: relative;
          display: grid;
          gap: 9px;
          min-width: 0;
          padding: 15px;
          border: 1px solid #29435c;
          border-radius: 14px;
          background: #0d1e32;
          color: inherit;
          text-decoration: none;
        }

        .stat-icon,
        .pending-icon,
        .quick-icon {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border: 1px solid #286277;
          border-radius: 11px;
          background: #123448;
          color: #76e5e0;
          font-size: 18px;
        }

        .stat-title {
          color: #91a8bf;
          font-size: 10px;
        }

        .stat-card strong {
          color: #e8f7ff;
          font-size: 25px;
          font-weight: 850;
        }

        .stat-arrow,
        .quick-arrow,
        .pending-arrow {
          position: absolute;
          top: 13px;
          right: 14px;
          color: #65d9d9;
          font-size: 15px;
        }

        .pending-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .pending-card {
          position: relative;
          display: grid;
          grid-template-columns: 36px 1fr;
          align-items: center;
          gap: 7px 11px;
          padding: 13px;
          border: 1px solid #3d4651;
          border-radius: 13px;
          background: #111f30;
          color: inherit;
          text-decoration: none;
        }

        .pending-name {
          color: #b8c9d9;
          font-size: 10px;
          font-weight: 700;
        }

        .pending-card strong {
          grid-column: 2;
          color: #f0d38b;
          font-size: 19px;
        }

        .notification-list {
          display: grid;
          gap: 9px;
        }

        .notification-card {
          display: grid;
          gap: 8px;
          padding: 14px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0d1d30;
        }

        .notification-unread {
          border-left: 3px solid #62dcd8;
        }

        .notification-read {
          opacity: .82;
        }

        .notification-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .notification-type,
        .notification-read-status {
          display: inline-flex;
          align-items: center;
          width: fit-content;
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .5px;
        }

        .notification-type {
          border: 1px solid #31516a;
          background: #142c42;
          color: #8bdcff;
        }

        .notification-type-success {
          border-color: #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .notification-type-warning {
          border-color: #6a5934;
          background: #332b1c;
          color: #f2d58b;
        }

        .notification-type-important {
          border-color: #71394b;
          background: #351b29;
          color: #ffb3bd;
        }

        .notification-read-status {
          background: #172a3d;
          color: #a3b8ca;
        }

        .notification-title {
          color: #e6f2ff;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .notification-message {
          margin: 0;
          color: #9aafc3;
          font-size: 10px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .notification-date {
          color: #6dd9d9;
          font-size: 9px;
        }

        .quick-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 9px;
        }

        .quick-card {
          position: relative;
          display: grid;
          grid-template-columns: 37px minmax(0, 1fr);
          align-items: center;
          gap: 8px 10px;
          min-width: 0;
          padding: 12px;
          border: 1px solid #263e56;
          border-radius: 13px;
          background: #0d1d30;
          color: inherit;
          text-decoration: none;
          transition: border-color .18s ease, background .18s ease;
        }

        .quick-name {
          min-width: 0;
          color: #e3effb;
          font-size: 10px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .quick-group {
          grid-column: 2;
          color: #6bcfd2;
          font-size: 8px;
          letter-spacing: .6px;
        }

        .activity-list {
          display: grid;
          gap: 8px;
        }

        .activity-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 13px;
          border: 1px solid #263e56;
          border-radius: 12px;
          background: #0d1d30;
        }

        .activity-icon {
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #123b39;
          color: #78e3bd;
        }

        .activity-content {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .activity-content strong {
          color: #e6f2ff;
          font-size: 11px;
        }

        .activity-content span,
        .activity-content time {
          color: #6dd9d9;
          font-size: 9px;
        }

        .activity-content p {
          margin: 2px 0;
          color: #9aafc3;
          font-size: 10px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .view-all {
          color: #70dedb;
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
        }

        .empty-state,
        .data-warning {
          padding: 16px;
          border: 1px solid #34465a;
          border-radius: 12px;
          background: #101f31;
          color: #9db2c8;
          font-size: 11px;
          line-height: 1.7;
        }

        .data-warning {
          margin-top: 15px;
          border-color: #725d37;
          color: #efd69a;
        }

        .system-panel {
          margin-top: 28px;
          padding: 18px;
          border: 1px solid #29445d;
          border-radius: 16px;
          background:
            radial-gradient(circle at 90% 0%, #d8b85c12, transparent 35%),
            #0c1c30;
        }

        .system-icon {
          color: #73e2dc;
          font-size: 22px;
        }

        .system-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          margin-top: 15px;
        }

        .system-grid div {
          display: grid;
          gap: 8px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }

        .system-grid span {
          color: #91a8bf;
          font-size: 9px;
        }

        .system-grid strong {
          color: #75e1dd;
          font-size: 21px;
        }

        .system-note {
          margin: 12px 0 0;
          color: #8ea6bd;
          font-size: 10px;
          line-height: 1.7;
        }

        .stat-card:hover,
        .pending-card:hover,
        .quick-card:hover {
          border-color: #52cbd1;
          background: #11283d;
        }

        .view-all:focus-visible,
        .stat-card:focus-visible,
        .pending-card:focus-visible,
        .quick-card:focus-visible {
          outline: 2px solid #55ded7;
          outline-offset: 3px;
        }

        /* LIGHT THEME */
        html[data-theme="light"] .dashboard {
          color: #173647;
        }

        html[data-theme="light"] .welcome {
          border-color: #b9d4dc;
          background:
            radial-gradient(circle at 90% 20%, #e8c86b35, transparent 30%),
            radial-gradient(circle at 85% 75%, #16aebd20, transparent 35%),
            linear-gradient(125deg, #e5f1f3, #f3f7f8);
        }

        html[data-theme="light"] .welcome h2 {
          color: #173647;
        }

        html[data-theme="light"] .welcome p,
        html[data-theme="light"] .session {
          color: #526e7b;
        }

        html[data-theme="light"] .brand-mark {
          border-color: #9acbd0;
          background: linear-gradient(145deg, #d6edf0, #eaf4f5);
          box-shadow: 0 0 28px #21b9c31a;
        }

        html[data-theme="light"] .brand-mark span {
          color: #078c9c;
        }

        html[data-theme="light"] .section-heading h2 {
          color: #173647;
        }

        html[data-theme="light"] .live-indicator {
          color: #54727f;
        }

        html[data-theme="light"] .stat-card,
        html[data-theme="light"] .quick-card,
        html[data-theme="light"] .activity-item,
        html[data-theme="light"] .notification-card {
          border-color: #c8dce1;
          background: #ffffff;
        }

        html[data-theme="light"] .stat-title,
        html[data-theme="light"] .pending-name,
        html[data-theme="light"] .system-grid span {
          color: #617b87;
        }

        html[data-theme="light"] .stat-card strong {
          color: #173647;
        }

        html[data-theme="light"] .pending-card {
          border-color: #d5dfe2;
          background: #f4f8f9;
        }

        html[data-theme="light"] .pending-name {
          color: #526d79;
        }

        html[data-theme="light"] .pending-card strong {
          color: #8c6b1d;
        }

        html[data-theme="light"] .quick-name,
        html[data-theme="light"] .activity-content strong,
        html[data-theme="light"] .notification-title {
          color: #173647;
        }

        html[data-theme="light"] .quick-group,
        html[data-theme="light"] .activity-content span,
        html[data-theme="light"] .activity-content time,
        html[data-theme="light"] .notification-date {
          color: #287e86;
        }

        html[data-theme="light"] .activity-content p,
        html[data-theme="light"] .notification-message {
          color: #526d79;
        }

        html[data-theme="light"] .notification-unread {
          border-left-color: #079eaa;
        }

        html[data-theme="light"] .notification-read-status {
          background: #edf3f5;
          color: #627b86;
        }

        html[data-theme="light"] .system-panel {
          border-color: #c6dce0;
          background:
            radial-gradient(circle at 90% 0%, #e8c86b28, transparent 35%),
            #f2f7f8;
        }

        html[data-theme="light"] .system-grid div {
          border-color: #d0e0e3;
          background: #ffffff;
        }

        html[data-theme="light"] .system-grid strong {
          color: #087f91;
        }

        html[data-theme="light"] .system-note {
          color: #607985;
        }

        html[data-theme="light"] .empty-state {
          border-color: #cbdde1;
          background: #f3f7f8;
          color: #58727e;
        }

        html[data-theme="light"] .data-warning {
          border-color: #d9c58f;
          background: #fff9e9;
          color: #775b20;
        }

        html[data-theme="light"] .stat-card:hover,
        html[data-theme="light"] .pending-card:hover,
        html[data-theme="light"] .quick-card:hover {
          border-color: #079db8;
          background: #eaf6f7;
        }

        @media (max-width: 720px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .quick-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .pending-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 430px) {
          .welcome {
            padding: 18px 14px;
          }

          .brand-mark {
            width: 66px;
            height: 66px;
            border-radius: 20px;
          }

          .brand-mark span {
            font-size: 36px;
          }

          .welcome h2 {
            font-size: 22px;
          }

          .welcome p {
            font-size: 10px;
          }

          .section-heading h2 {
            font-size: 16px;
          }

          .stat-card {
            padding: 12px;
          }

          .stat-card strong {
            font-size: 22px;
          }

          .pending-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .quick-card {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
