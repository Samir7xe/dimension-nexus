
"use client";

import Link from "next/link";
import { AdminShell } from "../admin-shell";

const modules = [
  {
    number: "01",
    title: "Product Management",
    description: "Manage digital products, product details, pricing and publishing.",
    category: "PRODUCTS",
    icon: "▣",
    href: "/creator-room-7f3c/information/products",
  },
  {
    number: "02",
    title: "Fashion Collections",
    description: "Create and organize fashion collections and products.",
    category: "FASHION",
    icon: "◇",
    href: "/creator-room-7f3c/information/fashion",
  },
  {
    number: "03",
    title: "Image Library",
    description: "Manage uploaded website and product images.",
    category: "MEDIA",
    icon: "▧",
    href: "/creator-room-7f3c/information/media",
  },
  {
    number: "04",
    title: "Categories",
    description: "Organize product types, categories and subcategories.",
    category: "ORGANIZATION",
    icon: "▤",
    href: "/creator-room-7f3c/information/categories",
  },
  {
    number: "05",
    title: "Website Content",
    description: "Manage website content and existing content modules.",
    category: "CONTENT",
    icon: "▩",
    href: "/creator-room-7f3c/information/content",
  },
  {
    number: "06",
    title: "User Management",
    description: "Review registered user accounts and available user information.",
    category: "USERS",
    icon: "♙",
    href: "/creator-room-7f3c/information/users",
  },
  {
    number: "07",
    title: "Activity Logs",
    description: "Review recorded administrative activities and system actions.",
    category: "ACTIVITY",
    icon: "◷",
    href: "/creator-room-7f3c/settings/activity-logs",
  },
];

export default function InformationPage() {
  return (
    <AdminShell
      activeGroup="information"
      title="Information"
      description="Website content and management modules."
    >
      <main className="information-page">
        <section className="information-hero">
          <div className="hero-content">
            <span className="eyebrow">
              DIMENSION NEXUS / INFORMATION
            </span>

            <h2>
              Manage Your
              <span> Website.</span>
            </h2>

            <p>
              Access your products, fashion collections, media,
              categories, website content and administration records
              from one workspace.
            </p>

            <div className="hero-stat">
              <strong>07</strong>
              <span>MANAGEMENT MODULES</span>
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
              <span className="eyebrow">YOUR WORKSPACE</span>
              <h2>Information Modules</h2>
              <p>
                Select a module to manage that area.
              </p>
            </div>

            <div className="module-count">
              <strong>07</strong>
              <span>MODULES</span>
            </div>
          </div>

          <div className="module-grid">
            {modules.map((module) => (
              <Link
                href={module.href}
                className="module-card"
                key={module.number}
              >
                <div className="card-top">
                  <div className="module-icon">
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
                  <span>OPEN MODULE</span>
                  <span className="open-arrow">↗</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="information-note">
          <div className="note-icon">i</div>

          <div>
            <strong>Information Center</strong>

            <p>
              Website content, product publishing, fashion,
              media and user information are managed here.
              Appearance, navigation, analytics, security
              and other system configurations remain under
              Settings. Public Seller System is not part
              of this workspace.
            </p>
          </div>
        </section>
      </main>

      <style jsx>{`
        .information-page {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          color: #edf5ff;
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
          border: 1px solid #263e56;
          border-radius: 16px;
          background: linear-gradient(145deg, #102239, #0b192b);
          color: #edf5ff;
          text-decoration: none;
          transition:
            border-color 0.2s ease,
            transform 0.2s ease;
        }

        .module-card:hover {
          transform: translateY(-2px);
          border-color: rgba(91, 218, 215, 0.65);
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
          color: #70e1dc;
          font-size: 20px;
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

        .information-note {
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

        .information-note strong {
          color: #e7f2ff;
          font-size: 11px;
        }

        .information-note p {
          margin: 5px 0 0;
          color: #8fa6bd;
          font-size: 10px;
          line-height: 1.8;
        }

        /* LIGHT THEME */

        html[data-theme="light"] .information-page {
          color: #173647;
        }

        html[data-theme="light"] .information-hero {
          border-color: #b9d4dc;
          background:
            radial-gradient(
              circle at 85% 45%,
              rgba(34, 190, 199, 0.13),
              transparent 30%
            ),
            radial-gradient(
              circle at 90% 5%,
              rgba(232, 195, 91, 0.17),
              transparent 32%
            ),
            linear-gradient(125deg, #e5f1f3, #f3f7f8);
        }

        html[data-theme="light"] .hero-content h2 {
          color: #173647;
        }

        html[data-theme="light"] .hero-content > p {
          color: #526e7b;
        }

        html[data-theme="light"] .hero-stat span {
          color: #617b87;
        }

        html[data-theme="light"] .decoration-ring {
          border-color: rgba(8, 143, 157, 0.25);
        }

        html[data-theme="light"] .ring-two {
          border-color: rgba(8, 143, 157, 0.4);
        }

        html[data-theme="light"] .decoration-core {
          border-color: #9acbd0;
          background: linear-gradient(145deg, #d6edf0, #eaf4f5);
          color: #078c9c;
        }

        html[data-theme="light"] .section-heading h2 {
          color: #173647;
        }

        html[data-theme="light"] .section-heading p {
          color: #607985;
        }

        html[data-theme="light"] .module-count {
          border-color: #c8dce1;
          background: #ffffff;
        }

        html[data-theme="light"] .module-count span {
          color: #607985;
        }

        html[data-theme="light"] .module-card {
          border-color: #c8dce1;
          background: linear-gradient(145deg, #ffffff, #f1f7f8);
          color: #173647;
        }

        html[data-theme="light"] .module-card:hover {
          border-color: #079db8;
        }

        html[data-theme="light"] .module-icon {
          border-color: #c1e1e3;
          background: #e8f5f5;
          color: #087f91;
        }

        html[data-theme="light"] .module-number {
          color: #8199a3;
        }

        html[data-theme="light"] .module-category {
          color: #287e86;
        }

        html[data-theme="light"] .card-content h3 {
          color: #173647;
        }

        html[data-theme="light"] .card-content p {
          color: #526d79;
        }

        html[data-theme="light"] .card-bottom {
          border-top-color: #d9e6e9;
          color: #087f91;
        }

        html[data-theme="light"] .information-note {
          border-color: #c8dce1;
          background: #f0f7f8;
        }

        html[data-theme="light"] .note-icon {
          border-color: #acd6d8;
          color: #087f91;
        }

        html[data-theme="light"] .information-note strong {
          color: #173647;
        }

        html[data-theme="light"] .information-note p {
          color: #526d79;
        }

        .module-card:focus-visible {
          outline: 2px solid #55ded7;
          outline-offset: 3px;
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

        @media (prefers-reduced-motion: reduce) {
          .module-card {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
