import type { Metadata } from "next";

const fashionTitle =
  "Fashion Collections | DIMENSION NEXUS";

const fashionDescription =
  "Explore fashion collections, discover new styles, and find products that express your identity on DIMENSION NEXUS.";

export const metadata: Metadata = {
  title: {
    absolute: fashionTitle,
  },

  description: fashionDescription,

  applicationName: "DIMENSION NEXUS",

  alternates: {
    canonical: "https://dimension-nexus.vercel.app/fashion",
  },

  openGraph: {
    type: "website",
    url: "https://dimension-nexus.vercel.app/fashion",
    siteName: "DIMENSION NEXUS",
    title: fashionTitle,
    description: fashionDescription,
    locale: "en_IN",
  },

  twitter: {
    card: "summary",
    title: fashionTitle,
    description: fashionDescription,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function FashionLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
