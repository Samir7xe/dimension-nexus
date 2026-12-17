
import type { Metadata } from "next";
import ThemeProvider from "../components/ThemeProvider";
import LanguageProvider from "../components/LanguageProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "DIMENSION NEXUS — Innovating Beyond Dimensions",
  description:
    "Explore digital products, applications, AI platforms, and technology innovations from DIMENSION NEXUS.",
  applicationName: "DIMENSION NEXUS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
                  var introSeen =
                    window.sessionStorage.getItem(
                      "dimension-nexus-intro-seen"
                    );

                  var reducedMotion =
                    window.matchMedia &&
                    window.matchMedia(
                      "(prefers-reduced-motion: reduce)"
                    ).matches;

                  if (!introSeen && !reducedMotion) {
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
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
