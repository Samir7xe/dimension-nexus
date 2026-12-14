
"use client";

import Link from "next/link";
import { AdminShell } from "../admin-shell";

const modules = [
  {
    number: "01",
    title: "Product Management",
    description: "Create, edit, publish and manage all digital products.",
    category: "PRODUCTS",
    icon: "▣",
    href: "/creator-room-7f3c/information/products",
  },
  {
    number: "02",
    title: "Categories & Subcategories",
    description: "Organize products into categories and subcategories.",
    category: "ORGANIZATION",
    icon: "▤",
    href: "/creator-room-7f3c/information/categories",
  },
  {
    number: "03",
    title: "APK & Version Manager",
    description: "Manage APK releases, version history and update settings.",
    category: "APPLICATION RELEASES",
    icon: "⬇",
    href: "/creator-room-7f3c/information/apk-manager",
  },
  {
    number: "04",
    title: "Product Relations",
    description: "Manage related products, alternatives and product connections.",
    category: "PRODUCT DISCOVERY",
    icon: "⇄",
    href: "/creator-room-7f3c/information/product-relations",
  },
  {
    number: "05",
    title: "Fashion Seller Management",
    description: "Review fashion seller applications and manage seller approvals.",
    category: "FASHION MARKETPLACE",
    icon: "♧",
    href: "/creator-room-7f3c/information/sellers",
  },
  {
    number: "06",
    title: "Seller Control",
    description: "Control seller accounts, activation, suspension and verification.",
    category: "FASHION MARKETPLACE",
    icon: "♙",
    href: "/creator-room-7f3c/information/seller-control",
  },
  {
    number: "07",
    title: "Seller Product Oversight",
    description: "Review seller products and manage publishing, visibility and verification.",
    category: "FASHION MODERATION",
    icon: "◈",
    href: "/creator-room-7f3c/information/seller-products",
  },
  {
    number: "08",
    title: "Fashion Collection Management",
    description:
      "Create Fashion collections, assign products, manage visibility and arrange collection order.",
    category: "FASHION MARKETPLACE",
    icon: "♧",
    href: "/creator-room-7f3c/information/fashion",
  },
  {
    number: "09",
    title: "Moderation Center",
    description: "Review reports, moderate reviews and manage content issues.",
    category: "MODERATION",
    icon: "⚑",
    href: "/creator-room-7f3c/moderation",
  },
  {
    number: "10",
    title: "Page Builder",
    description: "Create and manage website pages and layouts.",
    category: "WEBSITE STRUCTURE",
    icon: "▧",
    href: "/creator-room-7f3c/information/page-builder",
  },
  {
    number: "11",
    title: "Media Library",
    description: "Manage uploaded logos, images, videos and media assets.",
    category: "MEDIA ASSETS",
    icon: "▦",
    href: "/creator-room-7f3c/information/media",
  },
  {
    number: "12",
    title: "Website Appearance",
    description: "Manage the visual presentation of your website.",
    category: "DESIGN",
    icon: "◈",
    href: "/creator-room-7f3c/information/appearance",
  },
  {
    number: "13",
    title: "Navigation Management",
    description: "Organize website menus, navigation links and ordering.",
    category: "NAVIGATION",
    icon: "☷",
    href: "/creator-room-7f3c/information/navigation",
  },
  {
    number: "14",
    title: "Content Management",
    description: "Manage website descriptions and published information.",
    category: "CONTENT",
    icon: "▤",
    href: "/creator-room-7f3c/information/content",
  },
  {
    number: "15",
    title: "User Management",
    description: "Review user accounts and permitted account operations.",
    category: "USERS",
    icon: "♙",
    href: "/creator-room-7f3c/information/users",
  },
  {
    number: "16",
    title: "Messages & Support",
    description: "Review incoming support messages and user requests.",
    category: "COMMUNICATION",
    icon: "✉",
    href: "/creator-room-7f3c/information/support",
  },
];

export default function InformationPage() {
  return (
    <AdminShell
      activeGroup="information"
      title="Information"
      description="Website management and content control"
    >
      <main className="information-page">
        <section className="information-hero">
          <div className="hero-content">
            <span className="eyebrow">
              DIMENSION NEXUS / INFORMATION
            </span>

            <h2>
              Website <span>Management</span>
            </h2>

            <p>
              Manage products, application releases, fashion sellers,
              content, media, moderation and other website operations
              from one centralized workspace.
            </p>

            <div className="hero-bottom">
              <div className="hero-stat">
                <span className="stat-number">
                  {String(modules.length).padStart(2, "0")}
                </span>
                <span className="stat-label">
                  MANAGEMENT MODULES
                </span>
              </div>

              <div className="hero-divider" />

              <div className="hero-stat">
                <span className="stat-number">01</span>
                <span className="stat-label">
                  INFORMATION CENTER
                </span>
              </div>
            </div>
          </div>

          <div className="hero-decoration" aria-hidden="true">
            <div className="decoration-ring ring-one" />
            <div className="decoration-ring ring-two" />
            <div className="decoration-core">▤</div>
            <span className="decoration-dot dot-one" />
            <span className="decoration-dot dot-two" />
          </div>
        </section>

        <section className="modules-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR WORKSPACE</span>
              <h2>Information Modules</h2>
              <p>
                Select a dedicated module to manage that area.
              </p>
            </div>

            <div className="module-count">
              <strong>
                {String(modules.length).padStart(2, "0")}
              </strong>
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
                  <span className="open-label">
                    OPEN MODULE
                  </span>
                  <span className="open-indicator">
                    <span />
                  </span>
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
              This workspace contains website content, product and
              fashion seller management tools. System configuration
              and security controls remain separately under Settings.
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
          min-height: 230px;
          gap: 20px;
          padding: 30px;
          overflow: hidden;
          border: 1px solid rgba(60, 202, 211, 0.22);
          border-radius: 22px;
          background:
            radial-gradient(circle at 85% 45%, rgba(34, 190, 199, 0.15), transparent 30%),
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

        .stat-number {
          color: #72e2dc;
          font-size: 20px;
          font-weight: 850;
        }

        .stat-label {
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

        .hero-decoration {
          position: relative;
          display: grid;
          place-items: center;
          width: 165px;
          height: 165px;
          flex-shrink: 0;
        }

        .decoration-ring {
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

        .decoration-core {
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

        .decoration-dot {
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

        .modules-section {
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

        .module-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .module-card {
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

        .module-card::before {
          position: absolute;
          top: 0;
          left: 18px;
          right: 18px;
          height: 2px;
          border-radius: 0 0 5px 5px;
          background: linear-gradient(90deg, transparent, rgba(89, 218, 214, 0.7), transparent);
          content: "";
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .module-card:hover {
          transform: translateY(-3px);
          border-color: rgba(91, 218, 215, 0.65);
          background: linear-gradient(145deg, #132c44, #0c1d31);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
        }

        .module-card:hover::before {
          opacity: 1;
        }

        .card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .module-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border: 1px solid rgba(79, 207, 210, 0.2);
          border-radius: 13px;
          background: rgba(36, 174, 184, 0.11);
          color: #70e1dc;
          font-size: 21px;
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
        }

        .open-label {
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

        .module-card:hover .open-indicator {
          border-color: #65dcd7;
          background: rgba(42, 174, 181, 0.2);
        }

        .information-note {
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

        @media (max-width: 850px) {
          .module-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .information-hero {
            min-height: 205px;
            padding: 22px 18px;
          }

          .hero-decoration {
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

          .decoration-core {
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

          .stat-number {
            font-size: 17px;
          }

          .stat-label {
            font-size: 7px;
          }

          .modules-section {
            margin-top: 27px;
          }

          .section-heading h2 {
            font-size: 18px;
          }

          .module-grid {
            grid-template-columns: 1fr;
            gap: 11px;
          }

          .module-card {
            min-height: 175px;
            padding: 16px;
          }

          .card-content {
            margin-top: 13px;
          }

          .card-content h3 {
            font-size: 13px;
          }

          .information-note {
            padding: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .module-card,
          .module-card::before {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
