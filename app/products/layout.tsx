import type { Metadata } from "next";

const productsTitle =
  "Fashion Products | DIMENSION NEXUS";

const productsDescription =
  "Explore fashion products on DIMENSION NEXUS. Discover clothing, styles, and published fashion products in the Fashion All Grid.";

export const metadata: Metadata = {
  title: {
    absolute: productsTitle,
  },

  description: productsDescription,

  applicationName: "DIMENSION NEXUS",

  alternates: {
    canonical: "https://dimension-nexus.vercel.app/products",
  },

  openGraph: {
    type: "website",
    url: "https://dimension-nexus.vercel.app/products",
    siteName: "DIMENSION NEXUS",
    title: productsTitle,
    description: productsDescription,
    locale: "en_IN",
  },

  twitter: {
    card: "summary",
    title: productsTitle,
    description: productsDescription,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function ProductsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
