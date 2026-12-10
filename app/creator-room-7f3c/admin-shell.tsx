"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type AdminGroup = "information" | "home" | "settings";

type AdminShellProps = {
  activeGroup: AdminGroup;
  title: string;
  description?: string;
  children: ReactNode;
};

const navigation = [
  {
    id: "information" as const,
    label: "Information",
    icon: "▤",
    href: "/creator-room-7f3c/information",
  },
  {
    id: "home" as const,
    label: "Home",
    icon: "⌂",
    href: "/creator-room-7f3c/dashboard",
  },
  {
    id: "settings" as const,
    label: "Settings",
    icon: "⚙",
    href: "/creator-room-7f3c/settings",
  },
];

export default function AdminShell({
  activeGroup,
  title,
  description,
  children,
}: AdminShellProps) {
  return (
    <div className="nx-admin">
      <header className="nx-header">
        <Link
          href="/creator-room-7f3c/dashboard"
          className="nx-brand"
        >
          <span className="nx-brand-icon">N</span>

          <span>
            <strong>DIMENSION NEXUS</strong>
            <small>CONTROL CENTER</small>
          </span>
        </Link>

        <div className="nx-secure">
          <span className="nx-secure-dot" />
          SECURE ADMIN
        </div>
      </header>

      <main className="nx-main">
        <div className="nx-heading">
          <p className="nx-eyebrow">
            DIMENSION NEXUS / ADMIN
          </p>

          <h1>{title}</h1>

          {description && (
            <p className="nx-description">
              {description}
            </p>
          )}
        </div>

        <section className="nx-content">
          {children}
        </section>
      </main>

      <nav
        className="nx-bottom-nav"
        aria-label="Admin navigation"
      >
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
              <span className="nx-nav-icon">
                {item.icon}
              </span>

              <span className="nx-nav-label">
                {item.label}
              </span>

              {active && (
                <span className="nx-nav-indicator" />
              )}
            </Link>
          );
        })}
      </nav>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        .nx-admin {
          min-height: 100vh;
          color: #edf5ff;
          background:
            radial-gradient(
              ellipse at 50% -15%,
              #193b5b 0%,
              transparent 48%
            ),
            #07111f;
          font-family: Arial, Helvetica, sans-serif;
          padding-bottom: calc(94px + env(safe-area-inset-bottom));
        }

        .nx-header {
          height: 76px;
          padding: 0 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #ffffff12;
          background: rgba(8, 19, 34, 0.88);
          backdrop-filter: blur(18px);
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .nx-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: inherit;
        }

        .nx-brand-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          color: #071827;
          font-size: 22px;
          font-weight: 900;
          background: linear-gradient(135deg, #70e8dc, #79aaff);
          box-shadow: 0 5px 22px #58c8dc35;
        }

        .nx-brand strong {
          display: block;
          font-size: 12px;
          letter-spacing: 1.1px;
        }

        .nx-brand small {
          display: block;
          margin-top: 5px;
          color: #829bb8;
          font-size: 8px;
          letter-spacing: 2px;
        }

        .nx-secure {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #9db5cc;
          font-size: 8px;
          letter-spacing: 1px;
        }

        .nx-secure-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #61dfb5;
          box-shadow: 0 0 12px #61dfb5;
        }

        .nx-main {
          width: min(100% - 32px, 1100px);
          margin: 0 auto;
          padding-top: 32px;
        }

        .nx-heading {
          margin-bottom: 27px;
        }

        .nx-eyebrow {
          color: #70e8dc;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 2px;
          margin: 0 0 12px;
        }

        .nx-heading h1 {
          font-size: clamp(27px, 6vw, 38px);
          letter-spacing: -1px;
          margin: 0;
          font-weight: 750;
        }

        .nx-description {
          color: #9aadc5;
          font-size: 13px;
          line-height: 1.7;
          margin: 10px 0 0;
          max-width: 650px;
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
          min-height: 76px;
          padding: 9px 12px calc(9px + env(safe-area-inset-bottom));
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          align-items: center;
          background: rgba(8, 19, 34, 0.96);
          border-top: 1px solid #29425d;
          backdrop-filter: blur(22px);
        }

        .nx-nav-item {
          position: relative;
          min-height: 55px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 5px;
          border-radius: 13px;
          color: #8295ae;
          text-decoration: none;
          transition: color 0.2s ease;
        }

        .nx-nav-active {
          color: #70e8dc;
        }

        .nx-nav-icon {
          font-size: 22px;
          line-height: 1;
        }

        .nx-nav-label {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.3px;
        }

        .nx-nav-indicator {
          position: absolute;
          bottom: -5px;
          width: 22px;
          height: 3px;
          border-radius: 5px;
          background: #70e8dc;
          box-shadow: 0 0 12px #70e8dc88;
        }

        @media (min-width: 800px) {
          .nx-main {
            padding-top: 48px;
          }

          .nx-bottom-nav {
            left: 50%;
            right: auto;
            bottom: 18px;
            transform: translateX(-50%);
            width: min(460px, calc(100% - 30px));
            border: 1px solid #29425d;
            border-radius: 20px;
            padding-bottom: 9px;
          }

          .nx-admin {
            padding-bottom: 120px;
          }
        }

        @media (max-width: 420px) {
          .nx-header {
            padding: 0 15px;
          }

          .nx-brand strong {
            font-size: 10px;
          }

          .nx-secure {
            font-size: 7px;
          }
        }
      `}</style>
    </div>
  );
}
