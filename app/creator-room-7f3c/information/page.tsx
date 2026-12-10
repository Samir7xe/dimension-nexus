"use client";

import Link from "next/link";
import AdminShell from "../admin-shell";

const modules = [
  {
    number: "01",
    title: "Product & Application Management",
    description: "Create, edit, publish and manage digital products.",
    href: "/creator-room-7f3c/information/products",
    icon: "▣",
  },
  {
    number: "02",
    title: "Categories & Subcategories",
    description: "Organize products with categories and subcategories.",
    href: "/creator-room-7f3c/information/categories",
    icon: "▤",
  },
  {
    number: "03",
    title: "Page Builder",
    description: "Create and manage website pages and page layouts.",
    href: "/creator-room-7f3c/information/page-builder",
    icon: "▧",
  },
  {
    number: "04",
    title: "Media Library",
    description: "Manage uploaded logos, images, videos and media assets.",
    href: "/creator-room-7f3c/information/media",
    icon: "▧",
  },
  {
    number: "05",
    title: "Website Appearance",
    description: "Control the website's visual appearance and design settings.",
    href: "/creator-room-7f3c/information/appearance",
    icon: "◈",
  },
  {
    number: "06",
    title: "Navigation Management",
    description: "Manage menus, navigation links and their ordering.",
    href: "/creator-room-7f3c/information/navigation",
    icon: "☷",
  },
  {
    number: "07",
    title: "Content Management",
    description: "Manage website content, descriptions and published information.",
    href: "/creator-room-7f3c/information/content",
    icon: "▧",
  },
  {
    number: "08",
    title: "User Management",
    description: "Manage user accounts and permitted account operations.",
    href: "/creator-room-7f3c/information/users",
    icon: "♙",
  },
  {
    number: "09",
    title: "Messages & Support",
    description: "Review support messages and manage user requests.",
    href: "/creator-room-7f3c/information/support",
    icon: "✉",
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
        <section className="intro">
          <span className="eyebrow">WEBSITE MANAGEMENT</span>
          <h2>Information Center</h2>
          <p>
            Manage products, website content, media, users and other
            website-related modules from their dedicated sections.
          </p>
          <div className="intro-footer">
            <span className="intro-icon">▤</span>
            <span>
              <strong>9 Management Modules</strong>
              <small>Each module has its own dedicated page.</small>
            </span>
          </div>
        </section>

        <section className="modules">
          <div className="section-title">
            <div>
              <span className="eyebrow">ALL MODULES</span>
              <h2>Website Controls</h2>
            </div>
            <span className="count">09</span>
          </div>

          <div className="module-list">
            {modules.map((module) => (
              <Link
                href={module.href}
                className="module-card"
                key={module.number}
              >
                <span className="module-icon">{module.icon}</span>

                <span className="module-content">
                  <span className="module-number">{module.number}</span>
                  <strong>{module.title}</strong>
                  <small>{module.description}</small>
                </span>

                <span className="arrow">→</span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <style jsx>{`
        .information-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .intro {
          padding: 24px;
          border: 1px solid rgba(34, 211, 238, 0.2);
          border-radius: 19px;
          background: linear-gradient(125deg, #10243e, #0b182b);
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.7px;
        }

        .intro h2 {
          margin: 10px 0;
          font-size: clamp(23px, 4vw, 30px);
        }

        .intro > p {
          max-width: 620px;
          margin: 0;
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.8;
        }

        .intro-footer {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          padding-top: 17px;
          border-top: 1px solid #263c53;
        }

        .intro-icon {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          color: #22d3ee;
          background: rgba(34, 211, 238, 0.1);
          font-size: 22px;
        }

        .intro-footer > span:last-child {
          display: grid;
          gap: 5px;
        }

        .intro-footer strong {
          font-size: 13px;
        }

        .intro-footer small {
          color: #91a8c2;
          font-size: 11px;
        }

        .modules {
          margin-top: 30px;
        }

        .section-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .section-title h2 {
          margin: 7px 0 0;
          font-size: 19px;
        }

        .count {
          padding: 7px 12px;
          border: 1px solid #24445d;
          border-radius: 30px;
          color: #22d3ee;
          font-size: 12px;
          font-weight: 700;
        }

        .module-list {
          display: grid;
          gap: 11px;
        }

        .module-card {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          padding: 16px;
          border: 1px solid #243951;
          border-radius: 15px;
          background: #0d1c30;
          color: #eaf4ff;
          text-decoration: none;
          transition: border-color 0.2s, transform 0.2s;
        }

        .module-card:hover {
          border-color: #22d3ee;
          transform: translateY(-2px);
        }

        .module-icon {
          display: grid;
          place-items: center;
          width: 45px;
          height: 45px;
          flex-shrink: 0;
          border-radius: 13px;
          background: rgba(34, 211, 238, 0.1);
          color: #22d3ee;
          font-size: 21px;
        }

        .module-content {
          display: grid;
          gap: 5px;
          flex: 1;
          min-width: 0;
        }

        .module-number {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .module-content strong {
          font-size: 13px;
          line-height: 1.5;
        }

        .module-content small {
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.6;
        }

        .arrow {
          flex-shrink: 0;
          color: #22d3ee;
          font-size: 20px;
        }

        @media (max-width: 430px) {
          .intro {
            padding: 19px;
          }

          .module-card {
            gap: 11px;
            padding: 13px;
          }

          .module-icon {
            width: 39px;
            height: 39px;
          }

          .module-content strong {
            font-size: 12px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
