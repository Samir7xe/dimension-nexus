
import type { Metadata } from "next";
import ThemeProvider from "../components/ThemeProvider";
import LanguageProvider from "../components/LanguageProvider";
import { ProductDataProvider } from "../components/ProductDataProvider";
import "./globals.css";

const siteName = "DIMENSION NEXUS";
const siteUrl = "https://dimension-nexus.vercel.app";

const siteTitle = "DIMENSION NEXUS — Innovating Beyond Dimensions";

const siteDescription =
  "Explore digital products, applications, AI platforms, fashion collections, and technology innovations from DIMENSION NEXUS.";

const websiteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: siteName,
      url: siteUrl,
      description: siteDescription,
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: siteName,
      alternateName: "Dimension Nexus",
      url: siteUrl,
      description: siteDescription,
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
      inLanguage: ["en", "bn"],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: siteTitle,
    template: "%s | DIMENSION NEXUS",
  },

  description: siteDescription,

  applicationName: siteName,

  icons: {
    icon: [
      {
        url: "/favicon-512.png",
        type: "image/png",
        sizes: "512x512",
      },
    ],
  },

  verification: {
    google: "yHfK18KsH27BGUWiKzAQpP_-QVNkVBCe4mfVfmtKhxk",
  },

  keywords: [
    "Dimension Nexus",
    "Digital Products",
    "Technology",
    "Applications",
    "AI Platforms",
    "Fashion Marketplace",
    "Digital Innovation",
  ],

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    type: "website",
    siteName,
    title: siteTitle,
    description: siteDescription,
    locale: "en_US",
  },

  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Organization and Website Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteStructuredData).replace(
              /</g,
              "\\u003c"
            ),
          }}
        />

        {/* Initialize Intro Animation only on Homepage */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var root = document.documentElement;

                // Admin and all inner pages must skip homepage intro.
                if (window.location.pathname !== "/") {
                  root.dataset.introState = "skip";
                  return;
                }

                root.dataset.introState = "skip";

                try {
                  var reducedMotion =
                    window.matchMedia &&
                    window.matchMedia(
                      "(prefers-reduced-motion: reduce)"
                    ).matches;

                  // Show the intro on every homepage page load
                  // and refresh, unless reduced motion is enabled.
                  if (!reducedMotion) {
                    root.dataset.introState = "pending";
                  }
                } catch (error) {
                  root.dataset.introState = "skip";
                }
              })();
            `,
          }}
        />

        {/* Initialize saved theme before rendering */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var theme = localStorage.getItem(
                    "dimension-nexus-theme"
                  );

                  if (theme !== "light" && theme !== "dark") {
                    theme = "dark";
                  }

                  document.documentElement.dataset.theme = theme;
                } catch (error) {
                  document.documentElement.dataset.theme = "dark";
                }
              })();
            `,
          }}
        />
      </head>

      <body>
        <ThemeProvider>
          <LanguageProvider>
            <ProductDataProvider>
              {children}
            </ProductDataProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
