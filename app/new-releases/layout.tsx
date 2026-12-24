import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "New Releases | Dimension Nexus",
  description:
    "Discover the latest published apps, websites, digital tools and products on Dimension Nexus.",

  alternates: {
    canonical: "/new-releases",
  },

  openGraph: {
    title: "New Releases | Dimension Nexus",
    description:
      "Explore the latest digital products published on Dimension Nexus.",
    url: "/new-releases",
    siteName: "Dimension Nexus",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "New Releases | Dimension Nexus",
    description:
      "Discover the latest digital products across Dimension Nexus.",
  },
};

export default function NewReleasesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
