
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

const settingsModules = [
  {
    number: "01",
    title: "Security Center",
    description: "Manage admin security, session protection and security events.",
    category: "SECURITY",
    icon: "⌑",
    href: "/creator-room-7f3c/settings/security",
  },
  {
    number: "02",
    title: "SEO Management",
    description: "Configure search engine information and page visibility settings.",
    category: "SEARCH OPTIMIZATION",
    icon: "⌕",
    href: "/creator-room-7f3c/settings/seo",
  },
  {
    number: "03",
    title: "Analytics & Statistics",
    description: "Review recorded website traffic, downloads and platform activity.",
    category: "ANALYTICS",
    icon: "▥",
    href: "/creator-room-7f3c/settings/analytics",
  },
  {
    number: "04",
    title: "Announcements",
    description: "Configure global announcements and product announcement settings.",
    category: "COMMUNICATION",
    icon: "◉",
    href: "/creator-room-7f3c/settings/announcements",
  },
  {
    number: "05",
    title: "Notifications",
    description: "Manage administration notifications and notification preferences.",
    category: "ALERTS",
    icon: "♧",
    href: "/creator-room-7f3c/settings/notifications",
  },
  {
    number: "06",
    title: "Global Settings",
    description: "Configure general preferences and platform-wide settings.",
    category: "CONFIGURATION",
    icon: "⚙",
    href: "/creator-room-7f3c/settings/global",
  },
  {
    number: "07",
    title: "Activity Logs",
    description: "Review recorded administrator actions and audit history.",
    category: "AUDIT & HISTORY",
    icon: "▤",
    href: "/creator-room-7f3c/settings/activity-logs",
  },
  {
    number: "08",
    title: "Backup & Restore",
    description: "Review backup records and manage available recovery options.",
    category: "DATA PROTECTION",
    icon: "▣",
    href: "/creator-room-7f3c/settings/backup",
  },
];

export default async function SettingsPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  return (
    <AdminShell
      activeGroup="settings"
      title="Settings"
      description="Platform configuration, security and administration."
    >
      <main className="settings-page">
        <section className="settings-hero">
          <div className="hero-content">
            <span className="eyebrow">DIMENSION NEXUS / SETTINGS</span>

            <h2>
              Platform <span>Configuration</span>
            </h2>

            <p>
              Manage your platform security, system preferences,
              analytics and administrative configuration from
              their dedicated settings sections.
            </p>

            <div className="hero-bottom">
              <div className="hero-stat">
                <strong>08</strong>
                <span>SETTINGS MODULES</span>
              </div>

              <div className="hero-divider" />

              <div className="hero-stat">
                <strong>ADMIN</strong>
                <span>CONFIGURATION CENTER</span>
              </div>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="art-ring ring-one" />
            <div className="art-ring ring-two" />
            <div className="art-core">⚙</div>
            <span className="art-dot dot-one" />
            <span className="art-dot dot-two" />
          </div>
        </section>

        <section className="settings-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SYSTEM MANAGEMENT</span>
              <h2>Settings Modules</h2>
              <p>
                Select a section to manage its dedicated settings.
              </p>
            </div>

            <div className="module-count">
              <strong>08</strong>
              <span>MODULES</span>
            </div>
          </div>

          <div className="settings-grid">
            {settingsModules.map((item) => (
              <Link
                key={item.number}
                href={item.href}
                className="settings-card"
              >
                <div className="card-top">
                  <div className="settings-icon">
                    {item.icon}
                  </div>

                  <span className="module-number">
                    {item.number}
                  </span>
                </div>

                <div className="card-content">
                  <span className="module-category">
                    {item.category}
                  </span>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>
                </div>

                <div className="card-bottom">
                  <span>OPEN SETTINGS</span>

                  <span className="open-indicator">
                    <span />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="settings-note">
          <div className="note-icon">i</div>

          <div>
            <strong>Platform Settings</strong>

            <p>
              This area is reserved for system configuration,
              security and administrative controls. Website
              products, media and content management remain
              separately organized under Information.
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .settings-page {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: #edf5ff;
        }

        .settings-hero {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          min-height: 230px;
          padding: 30px;
          overflow: hidden;
          border: 1px solid rgba(60, 202, 211, 0.22);
          border-radius: 22px;
          background:
            radial-gradient(
              circle at 85% 45%,
              rgba(34, 190, 199, 0.15),
              transparent 30%
            ),
            linear-gradient(125deg, #112c47, #0b192d 75%);
        }

        .hero-content {
          position: relative;
          z-index: 2;
          max-width: 660px;
        }

        .eyebrow {
          color: #65dcd9;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.7px;
        }

        .hero-content h2 {
          margin: 13px 0 10px;
          font-size: clamp(25px, 5vw, 36px);
          font-weight: 850;
          letter-spacing: -1px;
          line-height: 1.2;
        }

        .hero-content h2 span {
          color: #69dfd9;
        }

        .hero-content > p {
          max-width: 570px;
          margin: 0;
          color: #9bb1c8;
          font-size: 12px;
          line-height: 1.85;
        }

        .hero-bottom {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-top: 24px;
        }

        .hero-stat {
          display: grid;
          gap: 4px;
        }

        .hero-stat strong {
          color: #72e2dc;
          font-size: 19px;
          font-weight: 850;
        }

        .hero-stat span {
          color: #91a9c1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-divider {
          width: 1px;
          height: 35px;
          background: #36526b;
        }

        .hero-art {
          position: relative;
          display: grid;
          place-items: center;
          width: 165px;
          height: 165px;
          flex-shrink: 0;
        }

        .art-ring {
          position: absolute;
          border: 1px solid rgba(92, 218, 215, 0.25);
          border-radius: 50%;
        }

        .ring-one {
          width: 150px;
          height: 150px;
        }

        .ring-two {
          width: 112px;
          height: 112px;
          border-color: rgba(92, 218, 215, 0.4);
        }

        .art-core {
          display: grid;
          place-items: center;
          width: 72px;
          height: 72px;
          border: 1px solid rgba(101, 222, 218, 0.55);
          border-radius: 21px;
          background: linear-gradient(145deg, #16445a, #0b263f);
          color: #76e6df;
          font-size: 35px;
          box-shadow: 0 0 35px rgba(44, 195, 199, 0.17);
        }

        .art-dot {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #68e2dc;
          box-shadow: 0 0 12px #68e2dc;
        }

        .dot-one {
          top: 12px;
          right: 32px;
        }

        .dot-two {
          bottom: 19px;
          left: 14px;
          width: 5px;
          height: 5px;
        }

        .settings-section {
          margin-top: 34px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 19px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          color: #f0f6ff;
          font-size: 21px;
          font-weight: 850;
          letter-spacing: -0.4px;
        }

        .section-heading p {
          margin: 0;
          color: #8fa6bf;
          font-size: 11px;
          line-height: 1.7;
        }

        .module-count {
          display: grid;
          justify-items: center;
          gap: 3px;
          min-width: 58px;
          padding: 9px 12px;
          border: 1px solid #29485d;
          border-radius: 12px;
          background: #0d2034;
        }

        .module-count strong {
          color: #70dfda;
          font-size: 19px;
          font-weight: 850;
        }

        .module-count span {
          color: #8fa6bf;
          font-size: 7px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .settings-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .settings-card {
          position: relative;
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 205px;
          padding: 18px;
          overflow: hidden;
          border: 1px solid #263e56;
          border-radius: 17px;
          background: linear-gradient(145deg, #102239, #0b192b);
          color: #edf5ff;
          text-decoration: none;
          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        .settings-card::before {
          position: absolute;
          top: 0;
          left: 18px;
          right: 18px;
          height: 2px;
          border-radius: 0 0 5px 5px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(89, 218, 214, 0.7),
            transparent
          );
          content: "";
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .settings-card:hover {
          transform: translateY(-3px);
          border-color: rgba(91, 218, 215, 0.65);
          background: linear-gradient(145deg, #132c44, #0c1d31);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
        }

        .settings-card:hover::before {
          opacity: 1;
        }

        .card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .settings-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border: 1px solid rgba(79, 207, 210, 0.2);
          border-radius: 13px;
          background: rgba(36, 174, 184, 0.11);
          color: #70e1dc;
          font-size: 22px;
        }

        .module-number {
          color: #58738d;
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .card-content {
          flex: 1;
          margin-top: 17px;
        }

        .module-category {
          color: #65d9d5;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1.3px;
        }

        .card-content h3 {
          margin: 8px 0 7px;
          color: #edf5ff;
          font-size: 13px;
          font-weight: 800;
          line-height: 1.55;
        }

        .card-content p {
          margin: 0;
          color: #91a6bd;
          font-size: 10px;
          line-height: 1.75;
        }

        .card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 18px;
          padding-top: 12px;
          border-top: 1px solid rgba(79, 111, 139, 0.22);
          color: #71deda;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 0.9px;
        }

        .open-indicator {
          display: grid;
          place-items: center;
          width: 23px;
          height: 23px;
          border: 1px solid #31566a;
          border-radius: 8px;
          background: rgba(42, 174, 181, 0.08);
        }

        .open-indicator span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #6bded9;
        }

        .settings-card:hover .open-indicator {
          border-color: #65dcd7;
          background: rgba(42, 174, 181, 0.2);
        }

        .settings-note {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          margin-top: 25px;
          padding: 17px;
          border: 1px solid rgba(73, 164, 190, 0.2);
          border-radius: 15px;
          background: rgba(13, 31, 49, 0.85);
        }

        .note-icon {
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          flex-shrink: 0;
          border: 1px solid rgba(94, 212, 212, 0.35);
          border-radius: 50%;
          color: #70dfda;
          font-size: 13px;
          font-weight: 850;
        }

        .settings-note strong {
          color: #e7f2ff;
          font-size: 11px;
        }

        .settings-note p {
          margin: 5px 0 0;
          color: #8fa6bd;
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 850px) {
          .settings-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .settings-hero {
            min-height: 205px;
            padding: 22px 18px;
          }

          .hero-art {
            width: 95px;
            height: 115px;
            margin-right: -12px;
          }

          .ring-one {
            width: 100px;
            height: 100px;
          }

          .ring-two {
            width: 75px;
            height: 75px;
          }

          .art-core {
            width: 52px;
            height: 52px;
            border-radius: 16px;
            font-size: 27px;
          }

          .hero-content h2 {
            font-size: 25px;
          }

          .hero-content > p {
            font-size: 10px;
          }

          .hero-bottom {
            gap: 12px;
            margin-top: 19px;
          }

          .hero-stat strong {
            font-size: 16px;
          }

          .hero-stat span {
            font-size: 7px;
          }

          .settings-section {
            margin-top: 27px;
          }

          .section-heading h2 {
            font-size: 18px;
          }

          .settings-grid {
            grid-template-columns: 1fr;
            gap: 11px;
          }

          .settings-card {
            min-height: 175px;
            padding: 16px;
          }

          .card-content {
            margin-top: 13px;
          }

          .card-content h3 {
            font-size: 13px;
          }

          .settings-note {
            padding: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .settings-card,
          .settings-card::before {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
