import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Trending Products | Dimension Nexus",
  description:
    "Discover trending apps, websites, digital tools and products gaining attention across Dimension Nexus.",

  alternates: {
    canonical: "/trending",
  },

  openGraph: {
    title: "Trending Products | Dimension Nexus",
    description:
      "Explore popular apps, websites, digital tools and products on Dimension Nexus.",
    url: "/trending",
    siteName: "Dimension Nexus",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Trending Products | Dimension Nexus",
    description:
      "Explore popular digital products across Dimension Nexus.",
  },
};

export default function TrendingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
