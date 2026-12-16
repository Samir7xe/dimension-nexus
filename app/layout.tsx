
import type { Metadata } from "next";
import ThemeProvider from "../components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "DIMENSION NEXUS — Innovating Beyond Dimensions",
  description:
    "Explore digital products, applications, AI platforms, and technology innovations from DIMENSION NEXUS.",
  applicationName: "DIMENSION NEXUS"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var theme = localStorage.getItem("dimension-nexus-theme");
                  if (theme !== "light" && theme !== "dark") {
                    theme = "dark";
                  }
                  document.documentElement.dataset.theme = theme;
                } catch (error) {
                  document.documentElement.dataset.theme = "dark";
                }
              })();
            `
          }}
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
