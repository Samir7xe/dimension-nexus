import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Product Tags | Dimension Nexus",
  description:
    "Explore product tags, topics and technologies to discover apps, websites and digital products across Dimension Nexus.",

  alternates: {
    canonical: "/tags",
  },

  openGraph: {
    title: "Product Tags | Dimension Nexus",
    description:
      "Discover digital products by exploring topics and tags on Dimension Nexus.",
    url: "/tags",
    siteName: "Dimension Nexus",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Product Tags | Dimension Nexus",
    description:
      "Explore topics and discover digital products through Dimension Nexus tags.",
  },
};

export default function TagsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
