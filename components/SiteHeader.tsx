
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import BrandWordmark from "@/components/BrandWordmark";
import { useTheme } from "@/components/ThemeProvider";

export type SiteLanguage =
  | "EN"
  | "বাংলা"
  | "हिन्दी"
  | "ES"
  | "FR"
  | "AR"
  | "中文";

type HeaderVariant = "menu" | "back";

type SiteHeaderProps = {
  variant?: HeaderVariant;
  backHref?: string;
  language?: SiteLanguage;
  onLanguageChange?: (language: SiteLanguage) => void;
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

const menuItems = [
  {
    label: "Explore Products",
    href: "/products",
    description: "Explore applications and digital products",
  },
  {
    label: "Discover Our Vision",
    href: "/#vision",
    description: "Discover the vision of Dimension Nexus",
  },
  {
    label: "Philosophy",
    href: "/#philosophy",
    description: "Our philosophy and principles",
  },
  {
    label: "What's New",
    href: "/#updates",
    description: "Latest announcements and updates",
  },
  {
    label: "About Us",
    href: "/about",
    description: "Learn more about Dimension Nexus",
  },
  {
    label: "Help Center",
    href: "/help",
    description: "Find help and useful information",
  },
  {
    label: "Contact & Support",
    href: "/contact",
    description: "Contact our support team",
  },
];

export default function SiteHeader({
  variant = "menu",
  backHref = "/",
  language: controlledLanguage,
  onLanguageChange,
}: SiteHeaderProps) {
  const [internalLanguage, setInternalLanguage] =
    useState<SiteLanguage>(controlledLanguage ?? "EN");

  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const language = controlledLanguage ?? internalLanguage;

  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (controlledLanguage) {
      setInternalLanguage(controlledLanguage);
    }
  }, [controlledLanguage]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Node &&
        headerRef.current &&
        !headerRef.current.contains(target)
      ) {
        setMenuOpen(false);
        setLanguageOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setLanguageOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function changeLanguage(nextLanguage: SiteLanguage) {
    setInternalLanguage(nextLanguage);
    onLanguageChange?.(nextLanguage);
    setLanguageOpen(false);
  }

  function toggleMenu() {
    setMenuOpen((previous) => !previous);
    setLanguageOpen(false);
  }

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
              <i
                aria-hidden="true"
                style={{
                  position: "absolute",
                  width: 4,
                  height: 4,
                  borderRadius: "50%",
                  background: "var(--green)",
                  right: 7,
                  top: 10,
                }}
              />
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
          onClick={() => setMenuOpen(false)}
          style={{
            position: "fixed",
            inset: "68px 0 0",
            zIndex: 1001,
            background: "rgba(0, 8, 13, .62)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
          }}
        >
          <div
            id="site-navigation-panel"
            role="navigation"
            aria-label="Main navigation"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              height: "min(56vh, 440px)",
              minHeight: 250,
              overflowY: "auto",
              display: "grid",
              gridTemplateColumns: "minmax(220px, 340px) 1fr",
              background:
                "linear-gradient(145deg, rgba(8, 29, 39, .99), rgba(4, 19, 27, .98))",
              borderBottom: "1px solid var(--line)",
              boxShadow: "0 22px 55px rgba(0,0,0,.35)",
              animation: "menuEnter .25s ease both",
            }}
          >
            <nav
              aria-label="Explore Dimension Nexus"
              style={{
                padding: "13px 12px 18px",
                borderRight: "1px solid var(--line)",
              }}
            >
              {menuItems.map((item, index) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    minHeight: 44,
                    padding: "11px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    borderBottom:
                      index === menuItems.length - 1
                        ? "none"
                        : "1px solid rgba(169,220,220,.08)",
                    color: "#c5dadd",
                    fontSize: 12,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    style={{
                      color: "var(--green)",
                      fontSize: 17,
                    }}
                  >
                    ›
                  </span>
                </Link>
              ))}

              <div
                className="theme-menu-item"
                style={{
                  minHeight: 52,
                  padding: "10px 12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  borderTop: "1px solid rgba(169,220,220,.12)",
                  color: "#c5dadd",
                  fontSize: 12,
                  fontWeight: 600,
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
                      color: "#8daeb5",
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

            <div
              aria-hidden="true"
              style={{
                minWidth: 0,
                background:
                  "radial-gradient(ellipse at 50% 40%, rgba(20, 130, 135, .09), transparent 65%)",
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
