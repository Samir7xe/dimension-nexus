import type { Metadata } from "next";

const collectionsTitle =
  "Fashion Collections | DIMENSION NEXUS";

const collectionsDescription =
  "Explore fashion collections on DIMENSION NEXUS. Discover curated fashion products, styles, and collections.";

export const metadata: Metadata = {
  title: {
    absolute: collectionsTitle,
  },

  description: collectionsDescription,

  applicationName: "DIMENSION NEXUS",

  openGraph: {
    type: "website",
    siteName: "DIMENSION NEXUS",
    title: collectionsTitle,
    description: collectionsDescription,
    locale: "en_IN",
  },

  twitter: {
    card: "summary",
    title: collectionsTitle,
    description: collectionsDescription,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function FashionCollectionsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
