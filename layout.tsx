import type { Metadata } from "next";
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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
