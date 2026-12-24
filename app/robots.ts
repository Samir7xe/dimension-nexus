
import type { MetadataRoute } from "next";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE_URL = "https://dimension-nexus.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/products/",
          "/discover",
          "/trending",
          "/featured",
          "/new-releases",
          "/tags",
        ],
        disallow: [
          "/api/",
          "/creator-room-7f3c/",
          "/admin/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
