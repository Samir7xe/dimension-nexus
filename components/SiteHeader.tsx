
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import BrandWordmark from "@/components/BrandWordmark";
import { useTheme } from "@/components/ThemeProvider";
import {
  useLanguage,
  type SiteLanguage,
} from "@/components/LanguageProvider";

type HeaderVariant = "menu" | "back";

type SiteHeaderProps = {
  variant?: HeaderVariant;
  backHref?: string;
  language?: SiteLanguage;
  onLanguageChange?: (language: SiteLanguage) => void;
};

type NavigationItem = {
  id: string;
  label: string;
  url: string | null;
  target: "_self" | "_blank";
  displayOrder: number;
  children: NavigationItem[];
};

type NavigationResponse = {
  success: boolean;
  menu: {
    id: string;
    name: string;
    location: string;
    items: NavigationItem[];
  } | null;
};

const languages: {
  code: SiteLanguage;
  label: string;
}[] = [
  { code: "EN", label: "English" },
  { code: "বাংলা", label: "বাংলা" },
  { code: "हिन्दी", label: "हिन्दी" },
  { code: "ES", label: "Español" },
  { code: "FR", label: "Français" },
  { code: "AR", label: "العربية" },
  { code: "中文", label: "中文" },
];

function NavigationLink({
  item,
  onNavigate,
}: {
  item: NavigationItem;
  onNavigate?: () => void;
}) {
  const href = item.url;

  if (!href) {
    return (
      <span className="navigation-disabled">
        {item.label}
      </span>
    );
  }

  const external = item.target === "_blank";

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
      >
        {item.label}
        <span aria-hidden="true">›</span>
      </a>
    );
  }

  return (
    <Link href={href} onClick={onNavigate}>
      {item.label}
      <span aria-hidden="true">›</span>
    </Link>
  );
}

export default function SiteHeader({
  variant = "menu",
  backHref = "/",
  language: controlledLanguage,
  onLanguageChange,
}: SiteHeaderProps) {
  const {
    language: globalLanguage,
    setLanguage: setGlobalLanguage,
  } = useLanguage();

  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);

  const [navigationItems, setNavigationItems] = useState<
    NavigationItem[]
  >([]);

  const [navigationLoading, setNavigationLoading] =
    useState(true);

  const [navigationError, setNavigationError] =
    useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const menuHistoryRef = useRef(false);

  const language = controlledLanguage ?? globalLanguage;

  const { theme, toggleTheme } = useTheme();

  function changeLanguage(nextLanguage: SiteLanguage) {
    setGlobalLanguage(nextLanguage);
    onLanguageChange?.(nextLanguage);
    setLanguageOpen(false);
  }

  // Load public navigation from the database-backed API.
  useEffect(() => {
    if (variant !== "menu") return;

    const controller = new AbortController();

    async function loadNavigation() {
      setNavigationLoading(true);
      setNavigationError(false);

      try {
        const response = await fetch("/api/navigation", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Navigation request failed");
        }

        const data =
          (await response.json()) as NavigationResponse;

        if (!data.success) {
          throw new Error("Navigation response invalid");
        }

        setNavigationItems(
          Array.isArray(data.menu?.items)
            ? data.menu.items
            : []
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error(
          "Could not load public navigation:",
          error
        );

        setNavigationItems([]);
        setNavigationError(true);
      } finally {
        if (!controller.signal.aborted) {
          setNavigationLoading(false);
        }
      }
    }

    loadNavigation();

    return () => {
      controller.abort();
    };
  }, [variant]);

  // Browser Back and Android Back support.
  useEffect(() => {
    if (variant !== "menu" || !menuOpen) return;

    if (!menuHistoryRef.current) {
      window.history.pushState(
        { dimensionNexusMenu: true },
        "",
        window.location.href
      );

      menuHistoryRef.current = true;
    }

    function handlePopState() {
      menuHistoryRef.current = false;
      setMenuOpen(false);
      setLanguageOpen(false);
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [menuOpen, variant]);

  // Close drawer using its toggle, backdrop or browser Back.
  function closeMenu() {
    setMenuOpen(false);
    setLanguageOpen(false);

    if (menuHistoryRef.current) {
      menuHistoryRef.current = false;
      window.history.back();
    }
  }

  function toggleMenu() {
    if (menuOpen) {
      closeMenu();
      return;
    }

    setLanguageOpen(false);
    setMenuOpen(true);
  }

  // Escape key and outside language-menu handling.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (menuOpen) {
          closeMenu();
        } else {
          setLanguageOpen(false);
        }
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Node &&
        headerRef.current &&
        !headerRef.current.contains(target)
      ) {
        setLanguageOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );
    };
  }, [menuOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className="site-header"
        style={{
          height: 68,
          minHeight: 68,
          padding: "0 max(14px, calc((100% - 1280px) / 2))",
          gap: 12,
          zIndex: 1002,
        }}
      >
        <div className="header-left">
          {variant === "menu" ? (
            <button
              type="button"
              className={`menu-toggle ${
                menuOpen ? "menu-toggle-active" : ""
              }`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="site-navigation-panel"
              onClick={toggleMenu}
              style={{
                width: 42,
                height: 42,
                position: "relative",
                zIndex: 1003,
              }}
            >
              <span />
              <span />
              <span />
            </button>
          ) : (
            <Link
              href={backHref}
              aria-label="Go back"
              className="site-header-back"
              style={{
                width: 40,
                height: 40,
                display: "grid",
                placeItems: "center",
                border: "1px solid var(--line)",
                borderRadius: "50%",
                color: "var(--text)",
                fontSize: 23,
                lineHeight: 1,
              }}
            >
              ←
            </Link>
          )}
        </div>

        <Link
          href="/"
          className="header-brand"
          aria-label="Dimension Nexus Home"
          style={{
            gap: 7,
            textDecoration: "none",
          }}
        >
          <BrandLogo size={38} />
          <BrandWordmark compact />
        </Link>

        <div className="header-right">
          <button
            type="button"
            className="language-button"
            aria-label="Select language"
            aria-expanded={languageOpen}
            onClick={() => {
              setLanguageOpen((previous) => !previous);
              setMenuOpen(false);
            }}
            style={{
              minWidth: 66,
              padding: "8px 10px",
              fontSize: 11,
              gap: 7,
            }}
          >
            {language}
            <span className="language-chevron">⌄</span>
          </button>

          {languageOpen && (
            <div
              className="language-menu"
              role="menu"
              style={{
                zIndex: 1005,
                top: 50,
              }}
            >
              {languages.map((item) => (
                <button
                  type="button"
                  role="menuitem"
                  key={item.code}
                  className={
                    language === item.code
                      ? "language-selected"
                      : ""
                  }
                  onClick={() => changeLanguage(item.code)}
                >
                  {item.label}
                  {language === item.code && <span>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {variant === "menu" && menuOpen && (
        <div
          className="site-navigation-overlay"
          onClick={closeMenu}
          style={{
            position: "fixed",
            inset: "68px 0 0",
            zIndex: 1001,
            background: "rgba(0, 8, 13, .62)",
            backdropFilter: "blur(7px)",
            WebkitBackdropFilter: "blur(7px)",
            animation: "fadeIn .2s ease both",
          }}
        >
          <div
            id="site-navigation-panel"
            role="navigation"
            aria-label="Main navigation"
            onClick={(event) => event.stopPropagation()}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "clamp(250px, 50vw, 380px)",
              maxWidth: "85vw",
              height: "100%",
              overflowY: "auto",
              overscrollBehavior: "contain",
              display: "flex",
              flexDirection: "column",
              background:
                "linear-gradient(145deg, var(--surface-strong), var(--bg))",
              borderRight: "1px solid var(--line)",
              boxShadow: "18px 0 55px rgba(0,0,0,.32)",
              animation:
                "drawerEnter .28s cubic-bezier(.2,.8,.2,1) both",
            }}
          >
            <nav
              aria-label="Explore Dimension Nexus"
              style={{
                padding: "12px 12px 18px",
                display: "flex",
                flexDirection: "column",
                flex: 1,
              }}
            >
              {navigationLoading ? (
                <div
                  className="navigation-status"
                  role="status"
                  aria-live="polite"
                >
                  <span className="navigation-spinner" />
                  Loading navigation…
                </div>
              ) : navigationError ? (
                <div
                  className="navigation-status navigation-error"
                  role="alert"
                >
                  Navigation could not be loaded. Please try again
                  later.
                  <button
                    type="button"
                    onClick={() => {
                      setNavigationLoading(true);
                      setNavigationError(false);

                      fetch("/api/navigation", {
                        cache: "no-store",
                        headers: {
                          Accept: "application/json",
                        },
                      })
                        .then(async (response) => {
                          if (!response.ok) {
                            throw new Error(
                              "Navigation request failed"
                            );
                          }

                          return response.json();
                        })
                        .then((data: NavigationResponse) => {
                          if (!data.success) {
                            throw new Error(
                              "Invalid navigation response"
                            );
                          }

                          setNavigationItems(
                            Array.isArray(data.menu?.items)
                              ? data.menu.items
                              : []
                          );
                        })
                        .catch(() => {
                          setNavigationError(true);
                        })
                        .finally(() => {
                          setNavigationLoading(false);
                        });
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : navigationItems.length === 0 ? (
                <div className="navigation-status">
                  No navigation items are currently available.
                </div>
              ) : (
                <div className="database-navigation">
                  {navigationItems.map((item) => (
                    <div
                      className="database-navigation-group"
                      key={item.id}
                    >
                      <NavigationLink item={item} />

                      {item.children.length > 0 && (
                        <div className="database-subnavigation">
                          {item.children.map((child) => (
                            <NavigationLink
                              key={child.id}
                              item={child}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div
                className="theme-menu-item"
                style={{
                  minHeight: 58,
                  marginTop: 8,
                  padding: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  borderTop: "1px solid var(--line)",
                  color: "var(--text)",
                  fontSize: 12,
                  fontWeight: 650,
                }}
              >
                <span
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                  }}
                >
                  <span>Theme</span>

                  <span
                    style={{
                      color: "var(--muted)",
                      fontSize: 10,
                      fontWeight: 500,
                    }}
                  >
                    {theme === "dark" ? "Dark Mode" : "Light Mode"}
                  </span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === "light"}
                  aria-label="Toggle light and dark theme"
                  onClick={toggleTheme}
                  style={{
                    width: 54,
                    height: 29,
                    padding: 3,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent:
                      theme === "light" ? "flex-end" : "flex-start",
                    border: "1px solid var(--line)",
                    borderRadius: 30,
                    background:
                      theme === "light"
                        ? "rgba(7,157,184,.24)"
                        : "rgba(56,223,245,.12)",
                    cursor: "pointer",
                    transition: "background .2s ease",
                  }}
                >
                  <span
                    style={{
                      width: 21,
                      height: 21,
                      display: "grid",
                      placeItems: "center",
                      borderRadius: "50%",
                      background:
                        theme === "light" ? "#079db8" : "#38dff5",
                      color: "#04131b",
                      fontSize: 12,
                      lineHeight: 1,
                      boxShadow: "0 1px 5px rgba(0,0,0,.2)",
                    }}
                  >
                    {theme === "light" ? "☀" : "☾"}
                  </span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}

      <style jsx global>{`
        .menu-toggle {
          width: 42px !important;
          height: 42px !important;
          padding: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 6px !important;
          border: 0 !important;
          border-radius: 50%;
          background: transparent;
          cursor: pointer;
        }

        .menu-toggle span {
          display: block;
          flex: 0 0 2px;
          width: 25px;
          height: 2px;
          margin: 0;
          border-radius: 4px;
          background: #dff8f5;
          transform-origin: center;
          transition:
            transform .25s ease,
            opacity .2s ease;
        }

        .menu-toggle-active span:first-child {
          transform: translateY(8px) rotate(45deg);
        }

        .menu-toggle-active span:nth-child(2) {
          opacity: 0;
          transform: scaleX(0);
        }

        .menu-toggle-active span:last-child {
          transform: translateY(-8px) rotate(-45deg);
        }

        .menu-toggle:hover {
          background: rgba(53, 217, 242, .08);
        }

        .menu-toggle:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .site-navigation-overlay {
          touch-action: pan-y;
        }

        #site-navigation-panel {
          scrollbar-width: thin;
          scrollbar-color: var(--line) transparent;
        }

        .database-navigation {
          display: flex;
          flex-direction: column;
        }

        .database-navigation-group {
          border-bottom: 1px solid var(--line);
        }

        .database-navigation-group > a,
        .database-navigation-group > span {
          min-height: 46px;
          padding: 11px 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          color: var(--text);
          font-size: 12px;
          font-weight: 650;
          text-decoration: none;
          overflow-wrap: anywhere;
          transition:
            color .18s ease,
            background .18s ease,
            padding .18s ease;
        }

        .database-navigation-group > a:hover,
        .database-navigation-group > a:focus-visible,
        .database-subnavigation a:hover,
        .database-subnavigation a:focus-visible {
          color: var(--cyan) !important;
          background: rgba(56, 223, 245, .07);
          padding-left: 15px !important;
        }

        .database-navigation-group > a > span,
        .database-subnavigation a > span {
          flex-shrink: 0;
          color: var(--green);
          font-size: 19px;
        }

        .navigation-disabled {
          opacity: .65;
          cursor: default;
        }

        .database-subnavigation {
          display: grid;
          gap: 2px;
          padding: 0 0 8px 12px;
          border-left: 2px solid var(--cyan);
          margin: 0 0 8px 10px;
        }

        .database-subnavigation a,
        .database-subnavigation span {
          min-height: 36px;
          padding: 8px 9px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          border-radius: 6px;
          color: var(--muted);
          font-size: 11px;
          font-weight: 550;
          text-decoration: none;
          overflow-wrap: anywhere;
          transition:
            color .18s ease,
            background .18s ease,
            padding .18s ease;
        }

        .navigation-status {
          padding: 16px 10px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.6;
        }

        .navigation-status button {
          min-height: 34px;
          padding: 0 12px;
          border: 1px solid var(--line);
          border-radius: 8px;
          background: var(--surface-strong);
          color: var(--cyan);
          cursor: pointer;
        }

        .navigation-error {
          color: #e89aa4;
        }

        .navigation-spinner {
          width: 17px;
          height: 17px;
          border: 2px solid var(--line);
          border-top-color: var(--cyan);
          border-radius: 50%;
          animation: navigationSpin .7s linear infinite;
        }

        @keyframes navigationSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 600px) {
          #site-navigation-panel {
            width: 50vw !important;
            min-width: 250px;
            max-width: 85vw;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .menu-toggle span,
          .site-navigation-overlay,
          #site-navigation-panel,
          #site-navigation-panel a,
          .database-navigation a,
          .database-subnavigation a,
          .navigation-spinner {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </>
  );
}
