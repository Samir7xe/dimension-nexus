
"use client";

import Link from "next/link";
import AdminShell from "../admin-shell";

const sections = [
  {
    title: "Information",
    description: "Website content ও management",
    href: "/creator-room-7f3c/information",
    items: [
      ["Product & Application Management", "/creator-room-7f3c/information/products"],
      ["Categories & Subcategories", "/creator-room-7f3c/information/categories"],
      ["Page Builder", "/creator-room-7f3c/information/page-builder"],
      ["Media Library", "/creator-room-7f3c/information/media"],
      ["Website Appearance", "/creator-room-7f3c/information/appearance"],
      ["Navigation Management", "/creator-room-7f3c/information/navigation"],
      ["Content Management", "/creator-room-7f3c/information/content"],
      ["User Management", "/creator-room-7f3c/information/users"],
      ["Messages & Support", "/creator-room-7f3c/information/support"],
    ],
  },
  {
    title: "Settings",
    description: "Security, analytics ও system controls",
    href: "/creator-room-7f3c/settings",
    items: [
      ["Security Center", "/creator-room-7f3c/settings/security"],
      ["SEO Management", "/creator-room-7f3c/settings/seo"],
      ["Analytics & Statistics", "/creator-room-7f3c/settings/analytics"],
      ["Announcements", "/creator-room-7f3c/settings/announcements"],
      ["Notifications", "/creator-room-7f3c/settings/notifications"],
      ["Global Settings", "/creator-room-7f3c/settings/global"],
      ["Activity Logs", "/creator-room-7f3c/settings/activity-logs"],
      ["Backup & Restore", "/creator-room-7f3c/settings/backup"],
    ],
  },
];

export default function AdminDashboardPage() {
  return (
    <AdminShell
      activeGroup="home"
      title="Dashboard"
      description="Dimension Nexus Admin Control Center"
    >
      <main className="dashboard">
        <section className="welcome">
          <div>
            <span className="eyebrow">ADMIN CONTROL CENTER</span>
            <h2>Welcome to Dimension Nexus</h2>
            <p>
              Manage your website, products, content, security and platform
              settings from one place.
            </p>
          </div>
          <div className="welcome-icon">✦</div>
        </section>

        <section className="status-card">
          <div className="status-dot" />
          <div>
            <strong>System overview</strong>
            <p>
              Live statistics will appear here after database integration.
              No sample or fabricated statistics are displayed.
            </p>
          </div>
        </section>

        <section className="module-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CONTROL MODULES</span>
              <h2>Admin Modules</h2>
            </div>
            <span className="module-count">18 Modules</span>
          </div>

          <Link
            href="/creator-room-7f3c/information"
            className="main-module"
          >
            <span className="module-icon">▤</span>
            <span className="module-text">
              <strong>Information</strong>
              <small>9 website management modules</small>
            </span>
            <span className="arrow">→</span>
          </Link>

          <Link href="/creator-room-7f3c/settings" className="main-module">
            <span className="module-icon">⚙</span>
            <span className="module-text">
              <strong>Settings</strong>
              <small>8 system and configuration modules</small>
            </span>
            <span className="arrow">→</span>
          </Link>
        </section>

        {sections.map((section) => (
          <section className="module-section" key={section.title}>
            <div className="section-heading">
              <div>
                <h2>{section.title} Modules</h2>
                <p>{section.description}</p>
              </div>
              <Link href={section.href} className="view-all">
                View all →
              </Link>
            </div>

            <div className="module-grid">
              {section.items.map(([name, href], index) => (
                <Link href={href} className="module-card" key={href}>
                  <span className="card-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <strong>{name}</strong>
                  <span className="card-arrow">↗</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>

      <style jsx>{`
        .dashboard {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .welcome {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 25px;
          border: 1px solid rgba(34, 211, 238, 0.2);
          border-radius: 20px;
          background: linear-gradient(120deg, #10243e, #0b182b);
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .welcome h2 {
          margin: 10px 0 8px;
          font-size: clamp(21px, 4vw, 30px);
        }

        .welcome p,
        .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.7;
        }

        .welcome-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 58px;
          height: 58px;
          border-radius: 17px;
          color: #22d3ee;
          background: rgba(34, 211, 238, 0.1);
          font-size: 30px;
        }

        .status-card {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          margin-top: 18px;
          padding: 17px;
          border: 1px solid #243951;
          border-radius: 15px;
          background: #0c1b2d;
        }

        .status-dot {
          width: 9px;
          height: 9px;
          margin-top: 5px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #22d3ee;
        }

        .status-card strong {
          font-size: 13px;
        }

        .status-card p {
          margin: 5px 0 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.6;
        }

        .module-section {
          margin-top: 30px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .section-heading h2 {
          margin: 5px 0;
          font-size: 19px;
        }

        .module-count {
          padding: 7px 11px;
          border: 1px solid #24445d;
          border-radius: 30px;
          color: #22d3ee;
          font-size: 11px;
        }

        .main-module {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 11px;
          padding: 17px;
          border: 1px solid #243951;
          border-radius: 15px;
          background: #0d1c30;
          color: inherit;
          text-decoration: none;
          transition: border-color 0.2s, transform 0.2s;
        }

        .main-module:hover,
        .module-card:hover {
          border-color: #22d3ee;
          transform: translateY(-2px);
        }

        .module-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          border-radius: 12px;
          color: #22d3ee;
          background: rgba(34, 211, 238, 0.1);
          font-size: 21px;
        }

        .module-text {
          display: grid;
          gap: 5px;
          flex: 1;
        }

        .module-text strong {
          font-size: 14px;
        }

        .module-text small {
          color: #91a8c2;
          font-size: 11px;
        }

        .arrow,
        .card-arrow {
          color: #22d3ee;
          font-size: 19px;
        }

        .view-all {
          color: #22d3ee;
          font-size: 12px;
          text-decoration: none;
        }

        .module-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 11px;
        }

        .module-card {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 13px;
          min-height: 105px;
          padding: 15px;
          border: 1px solid #243951;
          border-radius: 14px;
          background: #0d1c30;
          color: #eaf4ff;
          text-decoration: none;
          transition: border-color 0.2s, transform 0.2s;
        }

        .card-number {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
        }

        .module-card strong {
          padding-right: 12px;
          font-size: 12px;
          line-height: 1.5;
        }

        .card-arrow {
          position: absolute;
          right: 13px;
          bottom: 12px;
        }

        @media (max-width: 430px) {
          .welcome {
            padding: 19px;
          }

          .welcome-icon {
            width: 45px;
            height: 45px;
            font-size: 23px;
          }

          .module-grid {
            gap: 8px;
          }

          .module-card {
            min-height: 100px;
            padding: 12px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
