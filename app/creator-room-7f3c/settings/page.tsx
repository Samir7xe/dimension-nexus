
import Link from "next/link";
import { AdminShell } from "../admin-shell";

const settingsGroups = [
  {
    title: "WEBSITE",
    description: "প্ল্যাটফর্মের সাধারণ তথ্য ও মূল কনফিগারেশন।",
    items: [
      {
        title: "Website Settings",
        description: "Platform name, support email, timezone ও maintenance notice পরিচালনা করুন।",
        href: "/creator-room-7f3c/settings/global",
        icon: "◎",
        label: "GENERAL",
      },
    ],
  },
  {
    title: "APPEARANCE & EXPERIENCE",
    description: "ওয়েবসাইটের চেহারা এবং ব্যবহারকারীর অভিজ্ঞতা নিয়ন্ত্রণ করুন।",
    items: [
      {
        title: "Appearance & Theme",
        description: "Website appearance এবং উপলব্ধ theme settings পরিচালনা করুন।",
        href: "/creator-room-7f3c/information/appearance",
        icon: "◐",
        label: "DESIGN",
      },
      {
        title: "Language & Regional",
        description: "Default language এবং regional preferences পরিচালনা করুন।",
        href: "/creator-room-7f3c/settings/global",
        icon: "文",
        label: "LANGUAGE",
      },
      {
        title: "Navigation",
        description: "Website navigation menu এবং navigation links পরিচালনা করুন।",
        href: "/creator-room-7f3c/information/navigation",
        icon: "☷",
        label: "MENU",
      },
    ],
  },
  {
    title: "DISCOVERY & SECURITY",
    description: "সার্চ ইঞ্জিন এবং Admin নিরাপত্তা সংক্রান্ত সেটিংস।",
    items: [
      {
        title: "SEO Settings",
        description: "Search appearance এবং website SEO configuration পরিচালনা করুন।",
        href: "/creator-room-7f3c/settings/seo",
        icon: "⌕",
        label: "SEO",
      },
      {
        title: "Security",
        description: "Admin security এবং account protection settings দেখুন।",
        href: "/creator-room-7f3c/settings/security",
        icon: "◇",
        label: "PROTECTION",
      },
    ],
  },
  {
    title: "SYSTEM MANAGEMENT",
    description: "Website-এর operational settings এবং data management।",
    items: [
      {
        title: "Notifications",
        description: "Admin notifications এবং notification preferences পরিচালনা করুন।",
        href: "/creator-room-7f3c/settings/notifications",
        icon: "♧",
        label: "ALERTS",
      },
      {
        title: "Backup & Restore",
        description: "উপলব্ধ backup এবং restore management tools ব্যবহার করুন।",
        href: "/creator-room-7f3c/settings/backup",
        icon: "⟳",
        label: "DATA",
      },
      {
        title: "Analytics",
        description: "Website performance এবং activity statistics দেখুন।",
        href: "/creator-room-7f3c/settings/analytics",
        icon: "▥",
        label: "INSIGHTS",
      },
      {
        title: "Activity Logs",
        description: "Admin activity এবং system operation history দেখুন।",
        href: "/creator-room-7f3c/settings/activity-logs",
        icon: "≡",
        label: "HISTORY",
      },
    ],
  },
];

export default function SettingsPage() {
  return (
    <AdminShell
      activeGroup="settings"
      title="Settings"
      description="Manage your website configuration, appearance and system preferences."
    >
      <main className="settings-home">
        <section className="settings-intro">
          <div className="intro-copy">
            <span className="intro-eyebrow">CONTROL CENTER / SETTINGS</span>
            <h2>Settings</h2>
            <p>
              Dimension Nexus-এর Website Configuration, Appearance,
              Security এবং System Preferences একটি জায়গা থেকে পরিচালনা করুন।
            </p>
          </div>

          <div className="intro-symbol" aria-hidden="true">
            <span>⚙</span>
          </div>

          <div className="intro-bottom">
            <span>
              <i />
              CENTRAL CONFIGURATION
            </span>
            <span>{settingsGroups.reduce((total, group) => total + group.items.length, 0)} MODULES</span>
          </div>
        </section>

        <div className="settings-groups">
          {settingsGroups.map((group, index) => (
            <section className="settings-group" key={group.title}>
              <div className="group-heading">
                <div className="group-number">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div>
                  <h3>{group.title}</h3>
                  <p>{group.description}</p>
                </div>
              </div>

              <div className="settings-grid">
                {group.items.map((item) => (
                  <Link
                    href={item.href}
                    className="settings-card"
                    key={item.title}
                  >
                    <div className="card-top">
                      <span className="card-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="card-label">{item.label}</span>
                    </div>

                    <div className="card-copy">
                      <h4>{item.title}</h4>
                      <p>{item.description}</p>
                    </div>

                    <div className="card-footer">
                      <span>Open settings</span>
                      <span className="card-arrow" aria-hidden="true">
                        →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="settings-footer-note">
          <span className="note-icon" aria-hidden="true">ⓘ</span>
          <div>
            <strong>Configuration information</strong>
            <p>
              প্রতিটি Settings module তার নিজস্ব বিদ্যমান পেজে পরিচালিত হয়।
              এখানে কোনো configuration পরিবর্তন করা হয় না।
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .settings-home {
          --settings-bg: var(--bg, #04131b);
          --settings-panel: var(--panel, #0a2631);
          --settings-text: var(--text, #f0fbfa);
          --settings-muted: var(--muted, #9bb4b9);
          --settings-line: var(--line, rgba(169,220,220,.14));
          --settings-cyan: var(--cyan, #38dff5);
          --settings-gradient: var(--gradient, linear-gradient(110deg,#38dff5,#168fbd,#4ce3a0));
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          padding: 0 0 32px;
          color: var(--settings-text);
        }

        .settings-intro {
          position: relative;
          overflow: hidden;
          padding: 27px;
          border: 1px solid var(--settings-line);
          border-radius: 19px;
          background:
            radial-gradient(ellipse at 90% 8%, rgba(56,223,245,.13), transparent 38%),
            radial-gradient(ellipse at 8% 100%, rgba(255,210,92,.08), transparent 42%),
            var(--settings-panel);
        }

        .intro-copy {
          position: relative;
          z-index: 1;
          max-width: 680px;
          padding-right: 65px;
        }

        .intro-eyebrow {
          color: var(--settings-cyan);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        .intro-copy h2 {
          margin: 12px 0 8px;
          color: var(--settings-text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 34px);
          letter-spacing: -.8px;
        }

        .intro-copy p {
          max-width: 590px;
          margin: 0;
          color: var(--settings-muted);
          font-size: 12px;
          line-height: 1.85;
        }

        .intro-symbol {
          position: absolute;
          top: 25px;
          right: 25px;
          display: grid;
          place-items: center;
          width: 57px;
          height: 57px;
          border: 1px solid var(--settings-line);
          border-radius: 16px;
          background: var(--settings-bg);
          color: var(--settings-cyan);
          font-size: 28px;
        }

        .intro-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 23px;
          padding-top: 15px;
          border-top: 1px solid var(--settings-line);
          color: var(--settings-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.1px;
        }

        .intro-bottom span:first-child {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .intro-bottom i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--green, #4ce3a0);
          box-shadow: 0 0 10px var(--green, #4ce3a0);
        }

        .settings-groups {
          display: grid;
          gap: 27px;
          margin-top: 27px;
        }

        .settings-group {
          min-width: 0;
        }

        .group-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 13px;
        }

        .group-number {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          border: 1px solid var(--settings-line);
          border-radius: 10px;
          background: var(--settings-panel);
          color: var(--settings-cyan);
          font-size: 10px;
          font-weight: 800;
        }

        .group-heading h3 {
          margin: 0 0 4px;
          color: var(--settings-text);
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .8px;
        }

        .group-heading p {
          margin: 0;
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .settings-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .settings-card {
          display: flex;
          min-width: 0;
          min-height: 160px;
          flex-direction: column;
          padding: 17px;
          border: 1px solid var(--settings-line);
          border-radius: 14px;
          background: var(--surface-card, var(--settings-panel));
          transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease;
        }

        .settings-card:hover {
          border-color: var(--settings-cyan);
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(0,0,0,.08);
        }

        .settings-card:focus-visible {
          outline: 2px solid var(--settings-cyan);
          outline-offset: 3px;
        }

        .card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .card-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border: 1px solid var(--settings-line);
          border-radius: 11px;
          background: var(--settings-bg);
          color: var(--settings-cyan);
          font-size: 19px;
        }

        .card-label {
          color: var(--settings-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .card-copy {
          flex: 1;
          padding: 15px 0 13px;
        }

        .card-copy h4 {
          margin: 0 0 6px;
          color: var(--settings-text);
          font-size: 13px;
          font-weight: 800;
        }

        .card-copy p {
          max-width: 420px;
          margin: 0;
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.75;
        }

        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding-top: 11px;
          border-top: 1px solid var(--settings-line);
          color: var(--settings-cyan);
          font-size: 9px;
          font-weight: 800;
        }

        .card-arrow {
          font-size: 17px;
          transition: transform .2s ease;
        }

        .settings-card:hover .card-arrow {
          transform: translateX(4px);
        }

        .settings-footer-note {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          margin-top: 25px;
          padding: 15px;
          border: 1px solid var(--settings-line);
          border-radius: 12px;
          background: var(--settings-panel);
        }

        .note-icon {
          color: var(--settings-cyan);
          font-size: 17px;
        }

        .settings-footer-note strong {
          color: var(--settings-text);
          font-size: 10px;
        }

        .settings-footer-note p {
          margin: 5px 0 0;
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.7;
        }

        @media (max-width: 600px) {
          .settings-intro {
            padding: 19px;
            border-radius: 15px;
          }

          .intro-symbol {
            top: 17px;
            right: 17px;
            width: 43px;
            height: 43px;
            border-radius: 12px;
            font-size: 21px;
          }

          .intro-copy {
            padding-right: 43px;
          }

          .intro-copy p {
            font-size: 11px;
          }

          .settings-groups {
            gap: 23px;
            margin-top: 22px;
          }

          .settings-grid {
            grid-template-columns: 1fr;
            gap: 9px;
          }

          .settings-card {
            min-height: 145px;
            padding: 15px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .settings-card,
          .card-arrow {
            transition: none;
          }

          .settings-card:hover {
            transform: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
