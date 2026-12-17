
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
    title: "Website Appearance",
    description: "Manage website identity, logo, favicon and brand colors.",
    category: "DESIGN & THEME",
    icon: "◈",
    href: "/creator-room-7f3c/information/appearance",
  },
  {
    number: "03",
    title: "Navigation Management",
    description: "Organize website menus, navigation links and ordering.",
    category: "WEBSITE NAVIGATION",
    icon: "☷",
    href: "/creator-room-7f3c/information/navigation",
  },
  {
    number: "04",
    title: "Global & Language Settings",
    description: "Configure default language, timezone and platform preferences.",
    category: "CONFIGURATION",
    icon: "⚙",
    href: "/creator-room-7f3c/settings/global",
  },
  {
    number: "05",
    title: "SEO Management",
    description: "Configure search engine information and page visibility.",
    category: "SEARCH OPTIMIZATION",
    icon: "⌕",
    href: "/creator-room-7f3c/settings/seo",
  },
  {
    number: "06",
    title: "Analytics & Statistics",
    description: "Review recorded website traffic, downloads and activity.",
    category: "ANALYTICS",
    icon: "▥",
    href: "/creator-room-7f3c/settings/analytics",
  },
  {
    number: "07",
    title: "Announcements",
    description: "Configure global announcements and product announcements.",
    category: "COMMUNICATION",
    icon: "◉",
    href: "/creator-room-7f3c/settings/announcements",
  },
  {
    number: "08",
    title: "Notifications",
    description: "Manage administration notifications and preferences.",
    category: "ALERTS",
    icon: "♧",
    href: "/creator-room-7f3c/settings/notifications",
  },
  {
    number: "09",
    title: "Activity Logs",
    description: "Review administrator actions and audit history.",
    category: "AUDIT & HISTORY",
    icon: "▤",
    href: "/creator-room-7f3c/settings/activity-logs",
  },
  {
    number: "10",
    title: "Backup & Restore",
    description: "Review backup records and available recovery options.",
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
              Manage platform security, appearance, language,
              navigation, analytics and administrative preferences
              from one centralized settings workspace.
            </p>

            <div className="hero-stat">
              <strong>{String(settingsModules.length).padStart(2, "0")}</strong>
              <span>SETTINGS MODULES</span>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="art-ring ring-one" />
            <div className="art-ring ring-two" />
            <div className="art-core">⚙</div>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SYSTEM MANAGEMENT</span>
              <h2>Settings Modules</h2>
              <p>Select a section to manage its dedicated settings.</p>
            </div>

            <div className="module-count">
              <strong>{String(settingsModules.length).padStart(2, "0")}</strong>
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
                  <div className="settings-icon">{item.icon}</div>
                  <span className="module-number">{item.number}</span>
                </div>

                <div className="card-content">
                  <span className="module-category">{item.category}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <div className="card-bottom">
                  <span>OPEN SETTINGS</span>
                  <span className="open-arrow">↗</span>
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
              এই বিভাগে Security, Website Appearance, Navigation,
              Language এবং System Configuration থাকবে। Products,
              Media এবং Website Content আলাদাভাবে Information
              বিভাগে থাকবে।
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
          gap: 18px;
          min-height: 205px;
          padding: 27px;
          overflow: hidden;
          border: 1px solid rgba(60, 202, 211, 0.22);
          border-radius: 21px;
          background:
            radial-gradient(circle at 85% 45%, rgba(34, 190, 199, 0.15), transparent 30%),
            linear-gradient(125deg, #112c47, #0b192d 75%);
        }

        .hero-content {
          position: relative;
          z-index: 2;
          max-width: 650px;
        }

        .eyebrow {
          color: #65dcd9;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .hero-content h2 {
          margin: 12px 0 9px;
          font-size: clamp(24px, 5vw, 34px);
          font-weight: 850;
          letter-spacing: -1px;
          line-height: 1.2;
        }

        .hero-content h2 span {
          color: #69dfd9;
        }

        .hero-content > p {
          max-width: 540px;
          margin: 0;
          color: #9bb1c8;
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-stat {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 20px;
        }

        .hero-stat strong {
          color: #72e2dc;
          font-size: 21px;
          font-weight: 850;
        }

        .hero-stat span {
          color: #91a9c1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-art {
          position: relative;
          display: grid;
          place-items: center;
          width: 145px;
          height: 145px;
          flex-shrink: 0;
        }

        .art-ring {
          position: absolute;
          border: 1px solid rgba(92, 218, 215, 0.3);
          border-radius: 50%;
        }

        .ring-one {
          width: 140px;
          height: 140px;
        }

        .ring-two {
          width: 105px;
          height: 105px;
          border-color: rgba(92, 218, 215, 0.45);
        }

        .art-core {
          display: grid;
          place-items: center;
          width: 67px;
          height: 67px;
          border: 1px solid rgba(101, 222, 218, 0.55);
          border-radius: 19px;
          background: linear-gradient(145deg, #16445a, #0b263f);
          color: #76e6df;
          font-size: 32px;
          box-shadow: 0 0 35px rgba(44, 195, 199, 0.17);
        }

        .settings-section {
          margin-top: 30px;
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
          font-weight: 850;
        }

        .section-heading p {
          margin: 0;
          color: #8fa6bf;
          font-size: 11px;
        }

        .module-count {
          display: grid;
          justify-items: center;
          gap: 3px;
          min-width: 56px;
          padding: 8px 10px;
          border: 1px solid #29485d;
          border-radius: 11px;
          background: #0d2034;
        }

        .module-count strong {
          color: #70dfda;
          font-size: 18px;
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
          gap: 12px;
        }

        .settings-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 185px;
          padding: 16px;
          border: 1px solid #263e56;
          border-radius: 16px;
          background: linear-gradient(145deg, #102239, #0b192b);
          color: #edf5ff;
          text-decoration: none;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .settings-card:hover {
          transform: translateY(-2px);
          border-color: rgba(91, 218, 215, 0.65);
        }

        .card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .settings-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          border: 1px solid rgba(79, 207, 210, 0.2);
          border-radius: 12px;
          background: rgba(36, 174, 184, 0.11);
          color: #70e1dc;
          font-size: 21px;
        }

        .module-number {
          color: #58738d;
          font-size: 11px;
          font-weight: 850;
        }

        .card-content {
          flex: 1;
          margin-top: 14px;
        }

        .module-category {
          color: #65d9d5;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1.1px;
        }

        .card-content h3 {
          margin: 7px 0 6px;
          color: #edf5ff;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
        }

        .card-content p {
          margin: 0;
          color: #91a6bd;
          font-size: 10px;
          line-height: 1.7;
        }

        .card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 14px;
          padding-top: 10px;
          border-top: 1px solid rgba(79, 111, 139, 0.22);
          color: #71deda;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
        }

        .open-arrow {
          font-size: 15px;
        }

        .settings-note {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 22px;
          padding: 15px;
          border: 1px solid rgba(73, 164, 190, 0.2);
          border-radius: 14px;
          background: rgba(13, 31, 49, 0.85);
        }

        .note-icon {
          display: grid;
          place-items: center;
          width: 27px;
          height: 27px;
          flex-shrink: 0;
          border: 1px solid rgba(94, 212, 212, 0.35);
          border-radius: 50%;
          color: #70dfda;
          font-size: 12px;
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
            min-height: 185px;
            padding: 20px 15px;
          }

          .hero-art {
            width: 85px;
            height: 100px;
            margin-right: -10px;
          }

          .ring-one {
            width: 90px;
            height: 90px;
          }

          .ring-two {
            width: 68px;
            height: 68px;
          }

          .art-core {
            width: 49px;
            height: 49px;
            border-radius: 14px;
            font-size: 24px;
          }

          .hero-content h2 {
            font-size: 23px;
          }

          .hero-content > p {
            font-size: 10px;
          }

          .settings-section {
            margin-top: 25px;
          }

          .section-heading h2 {
            font-size: 17px;
          }

          .settings-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .settings-card {
            min-height: 165px;
            padding: 12px;
          }

          .settings-icon {
            width: 34px;
            height: 34px;
            font-size: 18px;
          }

          .card-content {
            margin-top: 11px;
          }

          .card-content h3 {
            font-size: 11px;
          }

          .card-content p {
            font-size: 9px;
          }

          .card-bottom {
            margin-top: 11px;
          }

          .settings-note {
            padding: 13px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .settings-card {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
