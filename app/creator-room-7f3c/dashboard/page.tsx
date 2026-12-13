
import Link from "next/link";
import AdminShell from "../admin-shell";

const overview = [
  {
    title: "Information",
    description: "Products, media, categories and website content.",
    icon: "▤",
    href: "/creator-room-7f3c/information",
    label: "CONTENT MANAGEMENT",
  },
  {
    title: "Moderation",
    description: "Review reports, reviews and submitted content.",
    icon: "◈",
    href: "/creator-room-7f3c/moderation",
    label: "APPROVAL & MODERATION",
  },
  {
    title: "Settings",
    description: "Security, analytics, backups and platform controls.",
    icon: "⚙",
    href: "/creator-room-7f3c/settings",
    label: "SYSTEM CONFIGURATION",
  },
];

const modules = [
  {
    title: "Product Management",
    description: "Create, edit and manage published products.",
    icon: "▣",
    href: "/creator-room-7f3c/information/products",
    group: "INFORMATION",
  },
  {
    title: "Category Management",
    description: "Organize product categories and subcategories.",
    icon: "▤",
    href: "/creator-room-7f3c/information/categories",
    group: "INFORMATION",
  },
  {
    title: "Media Library",
    description: "Manage website images, logos and media.",
    icon: "▧",
    href: "/creator-room-7f3c/information/media",
    group: "INFORMATION",
  },
  {
    title: "APK Manager",
    description: "Manage Android application versions.",
    icon: "↓",
    href: "/creator-room-7f3c/information/apk-manager",
    group: "INFORMATION",
  },
  {
    title: "Website Content",
    description: "Manage website pages and content.",
    icon: "▩",
    href: "/creator-room-7f3c/information/content",
    group: "INFORMATION",
  },
  {
    title: "User Support",
    description: "Review support messages and requests.",
    icon: "✉",
    href: "/creator-room-7f3c/information/support",
    group: "INFORMATION",
  },
  {
    title: "Security Center",
    description: "Review platform security settings.",
    icon: "⬡",
    href: "/creator-room-7f3c/settings/security",
    group: "SETTINGS",
  },
  {
    title: "Analytics",
    description: "View available website analytics.",
    icon: "▥",
    href: "/creator-room-7f3c/settings/analytics",
    group: "SETTINGS",
  },
  {
    title: "Backup & Restore",
    description: "Manage database backup controls.",
    icon: "◫",
    href: "/creator-room-7f3c/settings/backup",
    group: "SETTINGS",
  },
  {
    title: "Global Settings",
    description: "Manage general platform configuration.",
    icon: "⚙",
    href: "/creator-room-7f3c/settings/global",
    group: "SETTINGS",
  },
];

export default function AdminDashboardPage() {
  return (
    <AdminShell
      activeGroup="home"
      title="Home"
      description="Your central workspace for managing Dimension Nexus."
    >
      <div className="nx-dashboard">
        <section className="nx-welcome">
          <div className="nx-welcome-content">
            <span className="nx-eyebrow">
              DIMENSION NEXUS ADMINISTRATION
            </span>

            <h2>
              Your Control
              <span> Center.</span>
            </h2>

            <p>
              Manage your platform, organize digital products
              and access important administration tools from
              one central workspace.
            </p>

            <div className="nx-welcome-status">
              <span />
              PRIVATE ADMIN WORKSPACE
            </div>
          </div>

          <div className="nx-welcome-art" aria-hidden="true">
            <div className="nx-orbit nx-orbit-one" />
            <div className="nx-orbit nx-orbit-two" />
            <div className="nx-core">N</div>
            <i className="nx-spark nx-spark-one" />
            <i className="nx-spark nx-spark-two" />
          </div>
        </section>

        <section className="nx-section">
          <div className="nx-section-heading">
            <div>
              <span className="nx-eyebrow">
                MAIN WORKSPACE
              </span>
              <h2>Administration</h2>
              <p>
                তিনটি প্রধান বিভাগের মাধ্যমে Admin Panel পরিচালনা করুন।
              </p>
            </div>
          </div>

          <div className="nx-overview-grid">
            {overview.map((item, index) => (
              <Link
                href={item.href}
                className={`nx-overview-card nx-overview-${index}`}
                key={item.title}
              >
                <div className="nx-card-top">
                  <span className="nx-card-icon">
                    {item.icon}
                  </span>
                  <span className="nx-card-arrow">↗</span>
                </div>

                <span className="nx-card-label">
                  {item.label}
                </span>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <span className="nx-card-link">
                  Open Section <span>→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="nx-section">
          <div className="nx-section-heading">
            <div>
              <span className="nx-eyebrow">
                QUICK ACCESS
              </span>
              <h2>Frequently Used Tools</h2>
              <p>
                গুরুত্বপূর্ণ Admin Tools সরাসরি খুলুন।
              </p>
            </div>
          </div>

          <div className="nx-module-grid">
            {modules.map((item) => (
              <Link
                href={item.href}
                className="nx-module-card"
                key={item.href}
              >
                <div className="nx-module-icon">
                  {item.icon}
                </div>

                <div className="nx-module-content">
                  <span>{item.group}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <span className="nx-module-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="nx-system-panel">
          <div className="nx-system-heading">
            <div className="nx-system-icon">⌘</div>
            <div>
              <span className="nx-eyebrow">
                PLATFORM INFORMATION
              </span>
              <h2>System Overview</h2>
            </div>
          </div>

          <div className="nx-system-notice">
            <span className="nx-notice-dot" />
            <div>
              <strong>
                Monitoring and reports
              </strong>
              <p>
                Analytics, database health and activity
                information are available through their
                respective administration sections.
                Only connected data will be displayed there.
              </p>
            </div>
          </div>

          <div className="nx-system-footer">
            <span>DIMENSION NEXUS</span>
            <span>ADMIN CONTROL CENTER</span>
          </div>
        </section>
      </div>

      <style>{`
        .nx-dashboard {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: #edf5ff;
        }

        .nx-welcome {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          min-height: 230px;
          padding: clamp(23px, 5vw, 38px);
          overflow: hidden;
          border: 1px solid rgba(42,195,207,.23);
          border-radius: 23px;
          background:
            radial-gradient(
              circle at 88% 50%,
              rgba(0,170,195,.16),
              transparent 30%
            ),
            linear-gradient(120deg,#102b45,#0b192d 72%);
          box-shadow: 0 18px 50px rgba(0,0,0,.15);
        }

        .nx-welcome-content {
          position: relative;
          z-index: 2;
          max-width: 650px;
        }

        .nx-eyebrow {
          color: #63dcd9;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .nx-welcome h2 {
          margin: 14px 0 10px;
          font-size: clamp(28px,5vw,40px);
          font-weight: 850;
          letter-spacing: -1.5px;
          line-height: 1.2;
        }

        .nx-welcome h2 span {
          color: #68e0d9;
        }

        .nx-welcome-content > p {
          max-width: 540px;
          margin: 0;
          color: #a0b4ca;
          font-size: 13px;
          line-height: 1.8;
        }

        .nx-welcome-status {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          margin-top: 23px;
          color: #9ab2c9;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .nx-welcome-status span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #5cdbb2;
          box-shadow: 0 0 10px rgba(92,219,178,.4);
        }

        .nx-welcome-art {
          position: relative;
          width: 165px;
          height: 165px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
        }

        .nx-orbit {
          position: absolute;
          border: 1px solid rgba(77,220,219,.27);
          border-radius: 50%;
        }

        .nx-orbit-one {
          width: 145px;
          height: 145px;
        }

        .nx-orbit-two {
          width: 110px;
          height: 110px;
          border-color: rgba(77,220,219,.4);
        }

        .nx-core {
          width: 73px;
          height: 73px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(109,231,225,.6);
          border-radius: 22px;
          background: linear-gradient(145deg,#123f58,#0a253e);
          color: #70e9df;
          font-size: 42px;
          font-weight: 900;
          box-shadow:
            0 0 40px rgba(40,208,205,.2),
            inset 0 1px 0 rgba(255,255,255,.1);
        }

        .nx-spark {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #6be5dd;
          box-shadow: 0 0 13px #6be5dd;
        }

        .nx-spark-one {
          top: 18px;
          right: 28px;
        }

        .nx-spark-two {
          bottom: 23px;
          left: 16px;
          width: 5px;
          height: 5px;
        }

        .nx-section {
          margin-top: 35px;
        }

        .nx-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 17px;
        }

        .nx-section-heading h2 {
          margin: 7px 0 5px;
          color: #f0f6ff;
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -.4px;
        }

        .nx-section-heading p {
          margin: 0;
          color: #8fa5bd;
          font-size: 12px;
          line-height: 1.7;
        }

        .nx-overview-grid {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 14px;
        }

        .nx-overview-card {
          min-width: 0;
          min-height: 220px;
          display: flex;
          flex-direction: column;
          padding: 20px;
          border: 1px solid #263e56;
          border-radius: 18px;
          background: linear-gradient(145deg,#102239,#0b192b);
          color: inherit;
          text-decoration: none;
          transition: .2s ease;
        }

        .nx-overview-card:hover,
        .nx-module-card:hover {
          transform: translateY(-3px);
          border-color: rgba(81,218,217,.65);
          background: #10263d;
        }

        .nx-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .nx-card-icon {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(76,209,210,.2);
          border-radius: 13px;
          background: rgba(41,174,184,.11);
          color: #70e4df;
          font-size: 22px;
        }

        .nx-card-arrow {
          color: #6c91ad;
          font-size: 19px;
        }

        .nx-card-label {
          margin-top: 18px;
          color: #65dcd9;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.1px;
        }

        .nx-overview-card h3 {
          margin: 7px 0 5px;
          color: #f0f6ff;
          font-size: 17px;
          font-weight: 800;
        }

        .nx-overview-card p {
          margin: 0;
          color: #8fa5bd;
          font-size: 11px;
          line-height: 1.7;
        }

        .nx-card-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: auto;
          padding-top: 18px;
          color: #70e4df;
          font-size: 10px;
          font-weight: 800;
        }

        .nx-module-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 12px;
        }

        .nx-module-card {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 16px;
          border: 1px solid #263c54;
          border-radius: 16px;
          background: #0d1d31;
          color: inherit;
          text-decoration: none;
          transition: .2s ease;
        }

        .nx-module-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(76,209,210,.2);
          border-radius: 13px;
          background: rgba(41,174,184,.1);
          color: #70e4df;
          font-size: 21px;
        }

        .nx-module-content {
          min-width: 0;
          flex: 1;
        }

        .nx-module-content > span {
          color: #62d9d7;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .nx-module-content h3 {
          margin: 5px 0;
          color: #edf5ff;
          font-size: 12px;
          font-weight: 800;
        }

        .nx-module-content p {
          margin: 0;
          color: #8fa5bd;
          font-size: 10px;
          line-height: 1.6;
        }

        .nx-module-arrow {
          flex-shrink: 0;
          color: #69dcd9;
          font-size: 17px;
        }

        .nx-system-panel {
          margin-top: 35px;
          padding: 21px;
          border: 1px solid #263c54;
          border-radius: 18px;
          background: linear-gradient(130deg,#102239,#0b192b);
        }

        .nx-system-heading {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .nx-system-icon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: rgba(42,171,185,.12);
          color: #69deda;
          font-size: 22px;
        }

        .nx-system-heading h2 {
          margin: 5px 0 0;
          font-size: 17px;
        }

        .nx-system-notice {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 18px;
          padding: 15px;
          border: 1px solid rgba(94,160,190,.17);
          border-radius: 13px;
          background: rgba(4,14,27,.48);
        }

        .nx-notice-dot {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          margin-top: 5px;
          border-radius: 50%;
          background: #e8b75d;
        }

        .nx-system-notice strong {
          font-size: 12px;
        }

        .nx-system-notice p {
          margin: 6px 0 0;
          color: #91a6bd;
          font-size: 11px;
          line-height: 1.75;
        }

        .nx-system-footer {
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

        @media (max-width: 700px) {
          .nx-overview-grid {
            grid-template-columns: 1fr;
          }

          .nx-overview-card {
            min-height: 190px;
          }
        }

        @media (max-width: 560px) {
          .nx-welcome {
            min-height: 205px;
            padding: 21px 17px;
            border-radius: 18px;
          }

          .nx-welcome h2 {
            font-size: 27px;
          }

          .nx-welcome-content > p {
            font-size: 11px;
          }

          .nx-welcome-art {
            width: 85px;
            height: 100px;
            margin-right: -12px;
          }

          .nx-orbit-one {
            width: 83px;
            height: 83px;
          }

          .nx-orbit-two {
            width: 62px;
            height: 62px;
          }

          .nx-core {
            width: 45px;
            height: 45px;
            border-radius: 14px;
            font-size: 26px;
          }

          .nx-module-grid {
            grid-template-columns: 1fr;
          }

          .nx-section-heading h2 {
            font-size: 19px;
          }

          .nx-system-panel {
            padding: 16px;
          }
        }

        @media (max-width: 360px) {
          .nx-welcome-art {
            width: 65px;
            margin-right: -15px;
          }

          .nx-welcome h2 {
            font-size: 24px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nx-overview-card,
          .nx-module-card {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
