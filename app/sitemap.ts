
import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function getBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL;

  if (vercelUrl) {
    return `https://${vercelUrl}`;
  }

  return "http://localhost:3000";
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();

  const staticRoutes = [
    "",
    "/fashion",
    "/products",
    "/discover",
    "/trending",
    "/featured",
    "/new-releases",
    "/tags",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: route === "" ? "daily" : "weekly",
      priority:
        route === ""
          ? 1
          : route === "/fashion"
            ? 0.9
            : 0.8,
    })
  );

  try {
    const products = await prisma.product.findMany({
      where: {
        publishStatus: "published",
        isVisible: true,
        OR: [
          { sellerId: null },
          {
            seller: {
              is: {
                status: "APPROVED",
                isActive: true,
              },
            },
          },
        ],
      },
      select: {
        slug: true,
        updatedAt: true,
        publishedAt: true,
      },
      orderBy: {
        publishedAt: "desc",
      },
    });

    const productEntries: MetadataRoute.Sitemap = products.map(
      (product) => ({
        url: `${baseUrl}/products/${encodeURIComponent(product.slug)}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      })
    );

    return [...staticEntries, ...productEntries];
  } catch (error) {
    console.error("Sitemap generation failed:", error);
    return staticEntries;
  }
}
