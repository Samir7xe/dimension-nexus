
import Link from "next/link";
import { AdminShell } from "../admin-shell";

const informationGroups = [
  {
    title: "WEBSITE INSIGHTS",
    description: "ওয়েবসাইটের ভিজিট, ব্যবহার এবং পারফরম্যান্সের তথ্য।",
    items: [
      {
        number: "01",
        title: "Analytics",
        description:
          "Website visits, product views, downloads, popular pages এবং user activity statistics দেখুন।",
        category: "ANALYTICS",
        icon: "▥",
        href: "/creator-room-7f3c/settings/analytics",
      },
    ],
  },
  {
    title: "ADMINISTRATION RECORDS",
    description: "Admin কার্যক্রম এবং নিরাপত্তা সংক্রান্ত রেকর্ড।",
    items: [
      {
        number: "02",
        title: "Activity Logs",
        description:
          "Admin activities, system operations এবং security event history পর্যালোচনা করুন।",
        category: "ACTIVITY",
        icon: "◷",
        href: "/creator-room-7f3c/settings/activity-logs",
      },
    ],
  },
];

const totalModules = informationGroups.reduce(
  (total, group) => total + group.items.length,
  0
);

export default function InformationPage() {
  return (
    <AdminShell
      activeGroup="information"
      title="Information"
      description="Website insights, statistics and administrative records."
    >
      <main className="information-page">
        <section className="information-hero">
          <div className="hero-content">
            <span className="eyebrow">
              DIMENSION NEXUS / INFORMATION
            </span>

            <h2>
              Website
              <span> Insights.</span>
            </h2>

            <p>
              আপনার Website-এর গুরুত্বপূর্ণ পরিসংখ্যান,
              ব্যবহারকারীর কার্যকলাপ এবং Administration Records
              একটি জায়গা থেকে দেখুন।
            </p>

            <div className="hero-stat">
              <strong>{String(totalModules).padStart(2, "0")}</strong>
              <span>INFORMATION MODULES</span>
            </div>
          </div>

          <div className="hero-decoration" aria-hidden="true">
            <div className="decoration-ring ring-one" />
            <div className="decoration-ring ring-two" />
            <div className="decoration-core">▤</div>
          </div>
        </section>

        <section className="modules-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">INFORMATION CENTER</span>
              <h2>Information Departments</h2>
              <p>
                তথ্য এবং রিপোর্ট দেখার জন্য একটি বিভাগ নির্বাচন করুন।
              </p>
            </div>

            <div className="module-count">
              <strong>{String(totalModules).padStart(2, "0")}</strong>
              <span>MODULES</span>
            </div>
          </div>

          <div className="department-list">
            {informationGroups.map((group, index) => (
              <section
                className="department"
                key={group.title}
              >
                <div className="department-heading">
                  <div className="department-number">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div>
                    <h3>{group.title}</h3>
                    <p>{group.description}</p>
                  </div>
                </div>

                <div className="module-grid">
                  {group.items.map((module) => (
                    <Link
                      href={module.href}
                      className="module-card"
                      key={module.number}
                    >
                      <div className="card-top">
                        <div className="module-icon" aria-hidden="true">
                          {module.icon}
                        </div>

                        <span className="module-number">
                          {module.number}
                        </span>
                      </div>

                      <div className="card-content">
                        <span className="module-category">
                          {module.category}
                        </span>

                        <h3>{module.title}</h3>

                        <p>{module.description}</p>
                      </div>

                      <div className="card-bottom">
                        <span>VIEW INFORMATION</span>
                        <span className="open-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>

        <section className="information-note">
          <div className="note-icon" aria-hidden="true">
            i
          </div>

          <div>
            <strong>Information Center</strong>

            <p>
              এই বিভাগে তথ্য, পরিসংখ্যান এবং রেকর্ড দেখার
              মডিউল রাখা হয়েছে। Product Publishing, Category,
              Announcement এবং অন্যান্য Management কার্যক্রম
              তাদের নির্ধারিত বিভাগে থাকবে।
            </p>
          </div>
        </section>
      </main>

      <style jsx>{`
        .information-page {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: var(--text, #edf5ff);
        }

        .information-hero {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 205px;
          gap: 18px;
          padding: 27px;
          overflow: hidden;
          border: 1px solid rgba(60, 202, 211, 0.22);
          border-radius: 21px;
          background:
            radial-gradient(
              circle at 85% 45%,
              rgba(34, 190, 199, 0.15),
              transparent 30%
            ),
            radial-gradient(
              circle at 90% 5%,
              rgba(232, 195, 91, 0.09),
              transparent 32%
            ),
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
          color: #edf5ff;
          font-size: clamp(24px, 5vw, 34px);
          font-weight: 850;
          letter-spacing: -1px;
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

        .hero-decoration {
          position: relative;
          display: grid;
          place-items: center;
          width: 145px;
          height: 145px;
          flex-shrink: 0;
        }

        .decoration-ring {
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

        .decoration-core {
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

        .modules-section {
          margin-top: 30px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 20px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          color: var(--heading-text, #f0f6ff);
          font-size: 20px;
          font-weight: 850;
        }

        .section-heading p {
          margin: 0;
          color: var(--muted, #8fa6bf);
          font-size: 11px;
        }

        .module-count {
          display: grid;
          justify-items: center;
          gap: 3px;
          min-width: 56px;
          padding: 8px 10px;
          border: 1px solid var(--line, #29485d);
          border-radius: 11px;
          background: var(--surface-strong, #0d2034);
        }

        .module-count strong {
          color: var(--cyan, #70dfda);
          font-size: 18px;
        }

        .module-count span {
          color: var(--muted, #8fa6bf);
          font-size: 7px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .department-list {
          display: grid;
          gap: 27px;
        }

        .department {
          min-width: 0;
        }

        .department-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .department-number {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border: 1px solid var(--line, #29485d);
          border-radius: 11px;
          background: var(--surface-strong, #0d2034);
          color: var(--cyan, #70dfda);
          font-size: 10px;
          font-weight: 850;
        }

        .department-heading h3 {
          margin: 0 0 5px;
          color: var(--heading-text, #edf5ff);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.8px;
        }

        .department-heading p {
          margin: 0;
          color: var(--muted, #8fa6bf);
          font-size: 10px;
          line-height: 1.7;
        }

        .module-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .module-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 185px;
          padding: 16px;
          border: 1px solid var(--line, #263e56);
          border-radius: 16px;
          background: var(--surface-card, linear-gradient(145deg, #102239, #0b192b));
          color: var(--text, #edf5ff);
          text-decoration: none;
          transition:
            border-color 0.2s ease,
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        .module-card:hover {
          transform: translateY(-2px);
          border-color: rgba(91, 218, 215, 0.65);
          box-shadow: var(--shadow-soft, 0 10px 28px rgba(0, 0, 0, 0.16));
        }

        .module-card:focus-visible {
          outline: 2px solid var(--cyan, #70dfda);
          outline-offset: 3px;
        }

        .card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .module-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          border: 1px solid rgba(79, 207, 210, 0.2);
          border-radius: 12px;
          background: rgba(36, 174, 184, 0.11);
          color: var(--cyan, #70e1dc);
          font-size: 20px;
        }

        .module-number {
          color: var(--muted, #58738d);
          font-size: 11px;
          font-weight: 850;
        }

        .card-content {
          flex: 1;
          margin-top: 14px;
        }

        .module-category {
          color: var(--teal, #65d9d5);
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1.1px;
        }

        .card-content h3 {
          margin: 7px 0 6px;
          color: var(--heading-text, #edf5ff);
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
        }

        .card-content p {
          margin: 0;
          color: var(--body-text, #91a6bd);
          font-size: 10px;
          line-height: 1.7;
        }

        .card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 14px;
          padding-top: 10px;
          border-top: 1px solid var(--line, rgba(79, 111, 139, 0.22));
          color: var(--cyan, #71deda);
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
        }

        .open-arrow {
          font-size: 15px;
        }

        .information-note {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 22px;
          padding: 15px;
          border: 1px solid var(--line, rgba(73, 164, 190, 0.2));
          border-radius: 14px;
          background: var(--surface, rgba(13, 31, 49, 0.85));
        }

        .note-icon {
          display: grid;
          place-items: center;
          width: 27px;
          height: 27px;
          flex-shrink: 0;
          border: 1px solid rgba(94, 212, 212, 0.35);
          border-radius: 50%;
          color: var(--cyan, #70dfda);
          font-size: 12px;
          font-weight: 850;
        }

        .information-note strong {
          color: var(--heading-text, #e7f2ff);
          font-size: 11px;
        }

        .information-note p {
          margin: 5px 0 0;
          color: var(--body-text, #8fa6bd);
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 850px) {
          .module-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .information-hero {
            min-height: 185px;
            padding: 20px 15px;
          }

          .hero-decoration {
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

          .decoration-core {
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

          .modules-section {
            margin-top: 25px;
          }

          .section-heading h2 {
            font-size: 17px;
          }

          .module-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .module-card {
            min-height: 165px;
            padding: 12px;
          }

          .module-icon {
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

          .information-note {
            padding: 13px;
          }
        }

        @media (max-width: 360px) {
          .information-hero {
            gap: 8px;
            padding-right: 11px;
            padding-left: 11px;
          }

          .hero-decoration {
            width: 70px;
            margin-right: -8px;
          }

          .hero-content h2 {
            font-size: 20px;
          }

          .module-card {
            padding: 10px;
          }

          .card-content h3 {
            font-size: 10px;
          }

          .card-content p {
            font-size: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .module-card {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
