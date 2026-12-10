
import Link from "next/link";
import AdminShell from "../admin-shell";

const quickActions = [
  {
    title: "Add New Product",
    description: "Create and publish a new digital product.",
    icon: "＋",
    href: "/creator-room-7f3c/information/products",
    label: "PRODUCT MANAGEMENT",
  },
  {
    title: "Manage Categories",
    description: "Organize your products and categories.",
    icon: "▤",
    href: "/creator-room-7f3c/information/categories",
    label: "CATEGORY CONTROL",
  },
  {
    title: "Edit Website Content",
    description: "Update pages and published website content.",
    icon: "▧",
    href: "/creator-room-7f3c/information/content",
    label: "CONTENT MANAGEMENT",
  },
  {
    title: "View Support Messages",
    description: "Review user messages and support requests.",
    icon: "✉",
    href: "/creator-room-7f3c/information/support",
    label: "USER SUPPORT",
  },
];

const controlGroups = [
  {
    title: "Website Management",
    description: "Manage the public website and its content.",
    icon: "◈",
    items: [
      {
        label: "Products",
        detail: "Products and applications",
        href: "/creator-room-7f3c/information/products",
      },
      {
        label: "Appearance",
        detail: "Website design and visual settings",
        href: "/creator-room-7f3c/information/appearance",
      },
      {
        label: "Media Library",
        detail: "Images, logos and media assets",
        href: "/creator-room-7f3c/information/media",
      },
      {
        label: "Page Builder",
        detail: "Website pages and layouts",
        href: "/creator-room-7f3c/information/page-builder",
      },
    ],
  },
  {
    title: "Platform & Security",
    description: "Manage system configuration and protection.",
    icon: "⚙",
    items: [
      {
        label: "Security Center",
        detail: "Security events and environment checks",
        href: "/creator-room-7f3c/settings/security",
      },
      {
        label: "Global Settings",
        detail: "General platform configuration",
        href: "/creator-room-7f3c/settings/global",
      },
      {
        label: "SEO Management",
        detail: "Search appearance and SEO information",
        href: "/creator-room-7f3c/settings/seo",
      },
      {
        label: "Backup & Restore",
        detail: "Backup records and restore management",
        href: "/creator-room-7f3c/settings/backup",
      },
    ],
  },
];

export default function AdminDashboardPage() {
  return (
    <AdminShell
      activeGroup="home"
      title="Dashboard"
      description="Your central workspace for monitoring and managing Dimension Nexus."
    >
      <div className="dashboard">
        <section className="welcome-panel">
          <div className="welcome-content">
            <span className="welcome-label">
              DIMENSION NEXUS ADMINISTRATION
            </span>

            <h2>
              Welcome to your
              <span> Control Center</span>
            </h2>

            <p>
              Manage your website, review important activities
              and access essential administration controls
              from one central workspace.
            </p>

            <div className="welcome-meta">
              <span className="meta-dot" />
              ADMIN WORKSPACE
              <span className="meta-divider" />
              PRIVATE ACCESS
            </div>
          </div>

          <div className="welcome-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-core">N</div>
            <div className="art-spark spark-one" />
            <div className="art-spark spark-two" />
          </div>
        </section>

        <section className="overview-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">WORKSPACE OVERVIEW</span>
              <h2>Administration Overview</h2>
              <p>
                A quick view of your main administration areas.
              </p>
            </div>
          </div>

          <div className="overview-grid">
            <Link
              href="/creator-room-7f3c/information"
              className="overview-card"
            >
              <span className="overview-icon information-icon">▤</span>
              <span className="overview-number">09</span>
              <strong>Information Modules</strong>
              <small>Website and content management</small>
              <span className="overview-action">Explore Information</span>
            </Link>

            <Link
              href="/creator-room-7f3c/settings"
              className="overview-card"
            >
              <span className="overview-icon settings-icon">⚙</span>
              <span className="overview-number">08</span>
              <strong>Settings Modules</strong>
              <small>System and platform configuration</small>
              <span className="overview-action">Explore Settings</span>
            </Link>

            <Link
              href="/creator-room-7f3c/information/support"
              className="overview-card"
            >
              <span className="overview-icon support-icon">✉</span>
              <span className="overview-number">INBOX</span>
              <strong>Messages & Support</strong>
              <small>Review user support requests</small>
              <span className="overview-action">Open Support</span>
            </Link>
          </div>
        </section>

        <section className="quick-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">FAST ACCESS</span>
              <h2>Quick Actions</h2>
              <p>
                Frequently used controls for everyday administration.
              </p>
            </div>
            <span className="section-symbol">✦</span>
          </div>

          <div className="quick-grid">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="quick-card"
              >
                <span className="quick-icon">{action.icon}</span>
                <span className="quick-label">{action.label}</span>
                <strong>{action.title}</strong>
                <small>{action.description}</small>
                <span className="quick-button">
                  Open Control
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="control-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">MANAGEMENT SHORTCUTS</span>
              <h2>Control Directory</h2>
              <p>
                Direct access to important website and system controls.
                Each control opens its dedicated page.
              </p>
            </div>
          </div>

          <div className="control-grid">
            {controlGroups.map((group) => (
              <div className="control-panel" key={group.title}>
                <div className="control-panel-heading">
                  <span className="control-group-icon">
                    {group.icon}
                  </span>
                  <div>
                    <h3>{group.title}</h3>
                    <p>{group.description}</p>
                  </div>
                </div>

                <div className="control-list">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="control-item"
                    >
                      <span className="control-item-dot" />
                      <span className="control-item-text">
                        <strong>{item.label}</strong>
                        <small>{item.detail}</small>
                      </span>
                      <span className="control-open">
                        Open
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="system-section">
          <div className="system-heading">
            <div className="system-icon">⌘</div>
            <div>
              <span className="section-eyebrow">SYSTEM INFORMATION</span>
              <h2>System Overview</h2>
            </div>
          </div>

          <div className="system-notice">
            <span className="notice-indicator" />
            <div>
              <strong>Live monitoring is not connected yet</strong>
              <p>
                Actual traffic, download totals, database health
                and recent activity will be displayed here after
                their respective tracking and monitoring
                integrations are connected.
              </p>
            </div>
          </div>

          <div className="system-footer">
            <span>DIMENSION NEXUS</span>
            <span>ADMIN WORKSPACE</span>
          </div>
        </section>
      </div>

      <style jsx>{`
        .dashboard {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: #edf5ff;
        }

        .welcome-panel {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          min-height: 230px;
          padding: clamp(23px, 5vw, 38px);
          overflow: hidden;
          border: 1px solid rgba(42, 195, 207, 0.23);
          border-radius: 23px;
          background:
            radial-gradient(
              circle at 88% 50%,
              rgba(0, 170, 195, 0.16),
              transparent 30%
            ),
            linear-gradient(120deg, #102b45, #0b192d 72%);
          box-shadow: 0 18px 50px rgba(0, 0, 0, 0.15);
        }

        .welcome-content {
          position: relative;
          z-index: 2;
          max-width: 650px;
        }

        .welcome-label,
        .section-eyebrow {
          color: #63dcd9;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .welcome-content h2 {
          max-width: 580px;
          margin: 14px 0 10px;
          font-size: clamp(25px, 5vw, 37px);
          font-weight: 800;
          letter-spacing: -1.2px;
          line-height: 1.2;
        }

        .welcome-content h2 span {
          color: #68e0d9;
        }

        .welcome-content > p {
          max-width: 550px;
          margin: 0;
          color: #a0b4ca;
          font-size: 13px;
          line-height: 1.8;
        }

        .welcome-meta {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 23px;
          color: #9ab2c9;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .meta-dot,
        .notice-indicator {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #5cdbb2;
          box-shadow: 0 0 10px rgba(92, 219, 178, 0.4);
        }

        .meta-divider {
          width: 1px;
          height: 12px;
          background: #456078;
        }

        .welcome-art {
          position: relative;
          width: 165px;
          height: 165px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
        }

        .art-orbit {
          position: absolute;
          border: 1px solid rgba(77, 220, 219, 0.24);
          border-radius: 50%;
        }

        .orbit-one {
          width: 145px;
          height: 145px;
        }

        .orbit-two {
          width: 110px;
          height: 110px;
          border-color: rgba(77, 220, 219, 0.36);
        }

        .art-core {
          width: 73px;
          height: 73px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(109, 231, 225, 0.6);
          border-radius: 22px;
          background: linear-gradient(145deg, #123f58, #0a253e);
          color: #70e9df;
          font-size: 42px;
          font-weight: 900;
          box-shadow:
            0 0 40px rgba(40, 208, 205, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
        }

        .art-spark {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #6be5dd;
          box-shadow: 0 0 13px #6be5dd;
        }

        .spark-one {
          top: 18px;
          right: 28px;
        }

        .spark-two {
          bottom: 23px;
          left: 16px;
          width: 5px;
          height: 5px;
        }

        .overview-section,
        .quick-section,
        .control-section,
        .system-section {
          margin-top: 34px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 17px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          color: #f0f6ff;
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.35px;
        }

        .section-heading p {
          margin: 0;
          color: #8fa5bd;
          font-size: 12px;
          line-height: 1.7;
        }

        .section-symbol {
          color: #5ddbd7;
          font-size: 25px;
        }

        .overview-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 13px;
        }

        .overview-card {
          min-width: 0;
          min-height: 175px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 18px;
          border: 1px solid #263c54;
          border-radius: 17px;
          background: linear-gradient(145deg, #102239, #0b192b);
          color: inherit;
          text-decoration: none;
          transition: 0.2s ease;
        }

        .overview-card:hover,
        .quick-card:hover,
        .control-panel:hover {
          border-color: rgba(81, 218, 217, 0.65);
          transform: translateY(-2px);
        }

        .overview-icon {
          width: 37px;
          height: 37px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          font-size: 19px;
        }

        .information-icon {
          color: #65dfe0;
          background: rgba(36, 192, 199, 0.12);
        }

        .settings-icon {
          color: #8bb8ff;
          background: rgba(84, 135, 218, 0.13);
        }

        .support-icon {
          color: #70dfb9;
          background: rgba(64, 189, 146, 0.12);
        }

        .overview-number {
          margin-top: 14px;
          color: #67e0da;
          font-size: 21px;
          font-weight: 850;
          letter-spacing: 0.3px;
        }

        .overview-card strong {
          margin-top: 5px;
          font-size: 13px;
          line-height: 1.5;
        }

        .overview-card small {
          margin-top: 4px;
          color: #8fa5bd;
          font-size: 10px;
          line-height: 1.5;
        }

        .overview-action {
          margin-top: auto;
          padding-top: 15px;
          color: #69dcd9;
          font-size: 10px;
          font-weight: 800;
        }

        .quick-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .quick-card {
          min-width: 0;
          min-height: 190px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 19px;
          border: 1px solid #263c54;
          border-radius: 17px;
          background: #0d1d31;
          color: inherit;
          text-decoration: none;
          transition: 0.2s ease;
        }

        .quick-icon {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(76, 209, 210, 0.2);
          border-radius: 13px;
          background: rgba(41, 174, 184, 0.11);
          color: #70e4df;
          font-size: 23px;
        }

        .quick-label {
          margin-top: 15px;
          color: #62d9d7;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .quick-card strong {
          margin-top: 6px;
          font-size: 14px;
        }

        .quick-card small {
          margin-top: 6px;
          color: #8fa5bd;
          font-size: 11px;
          line-height: 1.6;
        }

        .quick-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 32px;
          margin-top: auto;
          padding: 0 12px;
          border: 1px solid rgba(89, 213, 211, 0.25);
          border-radius: 9px;
          background: rgba(38, 173, 180, 0.09);
          color: #72e2dc;
          font-size: 10px;
          font-weight: 800;
        }

        .control-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .control-panel {
          min-width: 0;
          padding: 19px;
          border: 1px solid #263c54;
          border-radius: 18px;
          background: #0c1b2e;
          transition: 0.2s ease;
        }

        .control-panel-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 17px;
          border-bottom: 1px solid #243a51;
        }

        .control-group-icon {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(85, 213, 210, 0.18);
          border-radius: 13px;
          background: rgba(36, 170, 180, 0.1);
          color: #68dedb;
          font-size: 21px;
        }

        .control-panel-heading h3 {
          margin: 0;
          font-size: 14px;
          font-weight: 800;
        }

        .control-panel-heading p {
          margin: 5px 0 0;
          color: #8fa5bd;
          font-size: 10px;
          line-height: 1.5;
        }

        .control-list {
          display: grid;
          margin-top: 5px;
        }

        .control-item {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 2px;
          border-bottom: 1px solid rgba(80, 113, 143, 0.16);
          color: inherit;
          text-decoration: none;
        }

        .control-item:last-child {
          border-bottom: 0;
        }

        .control-item-dot {
          width: 6px;
          height: 6px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #4ccdc9;
        }

        .control-item-text {
          min-width: 0;
          flex: 1;
          display: grid;
          gap: 4px;
        }

        .control-item-text strong {
          font-size: 11px;
          font-weight: 750;
        }

        .control-item-text small {
          color: #849bb4;
          font-size: 9px;
          line-height: 1.5;
        }

        .control-open {
          flex-shrink: 0;
          padding: 6px 9px;
          border: 1px solid #29485c;
          border-radius: 8px;
          color: #78dcd8;
          font-size: 9px;
          font-weight: 800;
        }

        .control-item:hover .control-open {
          border-color: #59d8d3;
          background: rgba(41, 174, 180, 0.12);
        }

        .system-section {
          padding: 20px;
          border: 1px solid #263c54;
          border-radius: 18px;
          background: linear-gradient(130deg, #102239, #0b192b);
        }

        .system-heading {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .system-icon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: rgba(42, 171, 185, 0.12);
          color: #69deda;
          font-size: 22px;
        }

        .system-heading h2 {
          margin: 5px 0 0;
          font-size: 17px;
        }

        .system-notice {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 18px;
          padding: 15px;
          border: 1px solid rgba(94, 160, 190, 0.17);
          border-radius: 13px;
          background: rgba(4, 14, 27, 0.48);
        }

        .notice-indicator {
          margin-top: 5px;
          background: #e8b75d;
          box-shadow: 0 0 9px rgba(232, 183, 93, 0.35);
        }

        .system-notice strong {
          font-size: 12px;
        }

        .system-notice p {
          margin: 6px 0 0;
          color: #91a6bd;
          font-size: 11px;
          line-height: 1.75;
        }

        .system-footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 18px;
          padding-top: 13px;
          border-top: 1px solid #263c54;
          color: #7189a3;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        @media (max-width: 650px) {
          .welcome-panel {
            min-height: 205px;
          }

          .welcome-art {
            width: 105px;
            height: 120px;
            margin-right: -12px;
          }

          .orbit-one {
            width: 105px;
            height: 105px;
          }

          .orbit-two {
            width: 78px;
            height: 78px;
          }

          .art-core {
            width: 55px;
            height: 55px;
            border-radius: 17px;
            font-size: 31px;
          }

          .overview-grid {
            grid-template-columns: 1fr;
          }

          .overview-card {
            min-height: 145px;
          }

          .control-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 430px) {
          .welcome-panel {
            padding: 21px 17px;
            border-radius: 18px;
          }

          .welcome-content h2 {
            font-size: 25px;
          }

          .welcome-content > p {
            font-size: 11px;
          }

          .welcome-art {
            width: 76px;
            height: 100px;
            margin-right: -13px;
          }

          .orbit-one {
            width: 78px;
            height: 78px;
          }

          .orbit-two {
            width: 59px;
            height: 59px;
          }

          .art-core {
            width: 43px;
            height: 43px;
            border-radius: 13px;
            font-size: 25px;
          }

          .welcome-meta {
            flex-wrap: wrap;
            font-size: 7px;
          }

          .section-heading h2 {
            font-size: 18px;
          }

          .quick-grid {
            grid-template-columns: 1fr;
          }

          .quick-card {
            min-height: 175px;
          }

          .control-panel {
            padding: 15px;
          }

          .system-section {
            padding: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .overview-card,
          .quick-card,
          .control-panel {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
