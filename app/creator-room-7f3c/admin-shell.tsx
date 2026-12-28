
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import BrandLogo from "../../components/BrandLogo";
import BrandWordmark from "../../components/BrandWordmark";
import { logoutAdmin } from "./actions";

type AdminGroup = "information" | "home" | "settings";

type AdminShellProps = {
  activeGroup: AdminGroup;
  title: string;
  description?: string;
  children: ReactNode;
  showBrandHeader?: boolean;
};

const navigation = [
  {
    id: "information" as const,
    label: "Information",
    subtitle: "Website content",
    icon: "▤",
    href: "/creator-room-7f3c/information",
  },
  {
    id: "home" as const,
    label: "Home",
    subtitle: "Control center",
    icon: "⌂",
    href: "/creator-room-7f3c/dashboard",
  },
  {
    id: "settings" as const,
    label: "Settings",
    subtitle: "System controls",
    icon: "⚙",
    href: "/creator-room-7f3c/settings",
  },
];

export function AdminShell({
  activeGroup,
  title,
  description,
  children,
  showBrandHeader = true,
}: AdminShellProps) {
  return (
    <div className="nx-admin">
            {showBrandHeader && (
        <header className="nx-header">
          <Link
            href="/creator-room-7f3c/dashboard"
            className="nx-brand"
            aria-label="Dimension Nexus Home"
          >
            <BrandLogo size={43} className="nx-logo" />
            <span className="nx-brand-name">
              <BrandWordmark className="nx-wordmark" />
              <small>ADMIN CONTROL CENTER</small>
            </span>
          </Link>

          <div className="nx-header-actions">
            <div className="nx-security">
              <span className="nx-security-dot" />
              <span>SECURE SESSION</span>
            </div>

            <form action={logoutAdmin}>
              <button type="submit" className="nx-logout">
                <span aria-hidden="true">⇥</span>
                <span>Logout</span>
              </button>
            </form>
          </div>
        </header>
      )}

      <main className="nx-main">
        <div className="nx-breadcrumb">
          <span>DIMENSION NEXUS</span>
          <span className="nx-breadcrumb-separator">/</span>
          <span>ADMIN</span>
          <span className="nx-breadcrumb-separator">/</span>
          <strong>{title}</strong>
        </div>

        <section className="nx-page-heading">
          <div className="nx-heading-accent" />
          <div>
            <p className="nx-eyebrow">ADMIN WORKSPACE</p>
            <h1>{title}</h1>
            {description && (
              <p className="nx-description">{description}</p>
            )}
          </div>
        </section>

        <section className="nx-content">
          {children}
        </section>
      </main>

      <nav className="nx-bottom-nav" aria-label="Admin navigation">
        {navigation.map((item) => {
          const active = activeGroup === item.id;

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`nx-nav-item ${
                active ? "nx-nav-active" : ""
              }`}
            >
              <span className="nx-nav-icon" aria-hidden="true">
                {item.icon}
              </span>

              <span className="nx-nav-label">
                {item.label}
              </span>

              <span className="nx-nav-subtitle">
                {item.subtitle}
              </span>
            </Link>
          );
        })}
      </nav>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        html {
          background: #07111f;
        }

        body {
          margin: 0;
          background: #07111f;
        }

        .nx-admin {
          min-height: 100vh;
          min-height: 100dvh;
          color: #edf5ff;
          background:
            radial-gradient(
              ellipse at 50% -18%,
              rgba(14, 91, 125, 0.25),
              transparent 48%
            ),
            #07111f;
          font-family:
            Inter, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
          padding-bottom: calc(
            100px + env(safe-area-inset-bottom)
          );
        }

        .nx-header {
          position: sticky;
          top: 0;
          z-index: 30;
          min-height: 76px;
          padding: 12px clamp(16px, 4vw, 34px);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          border-bottom: 1px solid rgba(115, 165, 199, 0.14);
          background: rgba(7, 17, 31, 0.94);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }

        .nx-brand {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 11px;
          color: inherit;
          text-decoration: none;
        }

        .nx-logo {
          flex-shrink: 0;
          filter: drop-shadow(0 0 12px rgba(0, 208, 220, 0.18));
        }

        .nx-brand-name {
          width: 145px;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .nx-wordmark {
          width: 100%;
          height: 29px;
        }

        .nx-brand-name small {
          color: #819ab5;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 1.8px;
        }

        .nx-header-actions {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .nx-security {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 8px 10px;
          border: 1px solid rgba(64, 202, 170, 0.18);
          border-radius: 30px;
          background: rgba(30, 145, 119, 0.08);
          color: #9bd9c9;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.8px;
        }

        .nx-security-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #48d6a7;
          box-shadow: 0 0 10px rgba(72, 214, 167, 0.6);
        }

        .nx-logout {
          min-height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 0 12px;
          border: 1px solid rgba(255, 112, 132, 0.28);
          border-radius: 10px;
          background: rgba(255, 89, 112, 0.09);
          color: #ff9aa9;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease;
        }

        .nx-logout:hover {
          background: rgba(255, 89, 112, 0.17);
          border-color: rgba(255, 112, 132, 0.5);
        }

        .nx-logout:focus-visible {
          outline: 2px solid #ff9aa9;
          outline-offset: 3px;
        }

        .nx-main {
          width: min(100% - 34px, 1120px);
          margin: 0 auto;
          padding-top: 30px;
        }

        .nx-breadcrumb {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-bottom: 23px;
          color: #7289a4;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .nx-breadcrumb-separator {
          color: #3d617b;
        }

        .nx-breadcrumb strong {
          color: #6bdedb;
          font-weight: 800;
        }

        .nx-page-heading {
          display: flex;
          align-items: stretch;
          gap: 15px;
          margin-bottom: 27px;
        }

        .nx-heading-accent {
          width: 4px;
          flex-shrink: 0;
          border-radius: 8px;
          background: linear-gradient(
            180deg,
            #00dfd0,
            #078de0
          );
          box-shadow: 0 0 16px rgba(0, 211, 213, 0.2);
        }

        .nx-eyebrow {
          margin: 0 0 7px;
          color: #63d9d7;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .nx-page-heading h1 {
          margin: 0;
          color: #f1f7ff;
          font-size: clamp(27px, 5vw, 37px);
          font-weight: 800;
          letter-spacing: -1.1px;
          line-height: 1.2;
        }

        .nx-description {
          max-width: 680px;
          margin: 9px 0 0;
          color: #91a6bf;
          font-size: 13px;
          line-height: 1.75;
        }

        .nx-content {
          width: 100%;
          min-width: 0;
        }

        .nx-bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 50;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          align-items: center;
          min-height: 78px;
          padding: 8px 12px calc(
            8px + env(safe-area-inset-bottom)
          );
          border-top: 1px solid rgba(105, 164, 201, 0.2);
          background: rgba(7, 17, 31, 0.97);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }

        .nx-nav-item {
          position: relative;
          min-width: 0;
          min-height: 59px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border-radius: 15px;
          color: #8297b0;
          text-decoration: none;
          transition:
            background 0.2s ease,
            color 0.2s ease;
        }

        .nx-nav-icon {
          display: grid;
          place-items: center;
          width: 29px;
          height: 25px;
          font-size: 21px;
          line-height: 1;
        }

        .nx-nav-label {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.15px;
        }

        .nx-nav-subtitle {
          color: #637b96;
          font-size: 8px;
          font-weight: 500;
          letter-spacing: 0.2px;
        }

        .nx-nav-active {
          color: #69e4dc;
          background: rgba(20, 166, 174, 0.1);
        }

        .nx-nav-active .nx-nav-icon {
          color: #70e9df;
          filter: drop-shadow(
            0 0 7px rgba(70, 224, 220, 0.3)
          );
        }

        .nx-nav-active .nx-nav-subtitle {
          color: #83bdbd;
        }

        .nx-nav-item:focus-visible {
          outline: 2px solid #55ded7;
          outline-offset: 2px;
        }

        /* LIGHT THEME */
        html[data-theme="light"] {
          background: #f5f8fa;
        }

        html[data-theme="light"] body {
          background: #f5f8fa;
        }

        html[data-theme="light"] .nx-admin {
          color: #102b3a;
          background:
            radial-gradient(
              ellipse at 88% 8%,
              rgba(255, 205, 75, 0.17),
              transparent 35%
            ),
            radial-gradient(
              ellipse at 8% 58%,
              rgba(255, 225, 135, 0.11),
              transparent 36%
            ),
            #f5f8fa;
        }

        html[data-theme="light"] .nx-header {
          border-bottom-color: rgba(20, 72, 91, 0.14);
          background: rgba(248, 251, 252, 0.94);
        }

        html[data-theme="light"] .nx-brand-name small {
          color: #617985;
        }

        html[data-theme="light"] .nx-breadcrumb {
          color: #718894;
        }

        html[data-theme="light"] .nx-breadcrumb-separator {
          color: #8ba6b1;
        }

        html[data-theme="light"] .nx-page-heading h1 {
          color: #102b3a;
        }

        html[data-theme="light"] .nx-description {
          color: #526d79;
        }

        html[data-theme="light"] .nx-bottom-nav {
          border-top-color: rgba(20, 72, 91, 0.16);
          background: rgba(248, 251, 252, 0.96);
          box-shadow: 0 -8px 30px rgba(25, 66, 82, 0.06);
        }

        html[data-theme="light"] .nx-nav-item {
          color: #627d89;
        }

        html[data-theme="light"] .nx-nav-subtitle {
          color: #8299a2;
        }

        html[data-theme="light"] .nx-nav-active {
          color: #087f91;
          background: rgba(7, 157, 184, 0.09);
        }

        html[data-theme="light"] .nx-nav-active .nx-nav-icon {
          color: #079db8;
        }

        html[data-theme="light"] .nx-nav-active .nx-nav-subtitle {
          color: #397f88;
        }

        @media (min-width: 800px) {
          .nx-main {
            padding-top: 42px;
          }

          .nx-bottom-nav {
            left: 50%;
            right: auto;
            bottom: 18px;
            width: min(470px, calc(100% - 32px));
            min-height: 82px;
            transform: translateX(-50%);
            border: 1px solid rgba(105, 164, 201, 0.25);
            border-radius: 20px;
            padding-bottom: 8px;
            box-shadow: 0 14px 45px rgba(0, 0, 0, 0.35);
          }

          .nx-admin {
            padding-bottom: 125px;
          }

          html[data-theme="light"] .nx-bottom-nav {
            border: 1px solid rgba(20, 72, 91, 0.16);
            box-shadow: 0 14px 40px rgba(25, 66, 82, 0.12);
          }
        }

        @media (max-width: 480px) {
          .nx-header {
            min-height: 68px;
            padding: 10px 13px;
            gap: 8px;
          }

          .nx-logo {
            width: 37px;
            height: 37px;
          }

          .nx-brand {
            gap: 8px;
          }

          .nx-brand-name {
            width: 112px;
          }

          .nx-wordmark {
            height: 25px;
          }

          .nx-brand-name small {
            font-size: 6px;
            letter-spacing: 1.2px;
          }

          .nx-header-actions {
            gap: 6px;
          }

          .nx-security {
            gap: 5px;
            padding: 7px 8px;
            font-size: 7px;
          }

          .nx-logout {
            min-height: 34px;
            gap: 4px;
            padding: 0 9px;
            font-size: 10px;
          }

          .nx-main {
            width: calc(100% - 28px);
            padding-top: 23px;
          }

          .nx-page-heading {
            margin-bottom: 22px;
          }

          .nx-nav-label {
            font-size: 10px;
          }
        }

        @media (max-width: 360px) {
          .nx-brand-name {
            width: 96px;
          }

          .nx-security {
            padding: 6px;
            font-size: 6px;
          }

          .nx-logout {
            padding: 0 7px;
            font-size: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nx-nav-item,
          .nx-logout {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}

export default AdminShell;
