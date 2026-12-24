import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Featured Products | Dimension Nexus",
  description:
    "Explore handpicked apps, websites, digital tools and products specially selected by Dimension Nexus.",

  alternates: {
    canonical: "/featured",
  },

  openGraph: {
    title: "Featured Products | Dimension Nexus",
    description:
      "Discover specially selected digital products on Dimension Nexus.",
    url: "/featured",
    siteName: "Dimension Nexus",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Featured Products | Dimension Nexus",
    description:
      "Explore handpicked digital products across Dimension Nexus.",
  },
};

export default function FeaturedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
