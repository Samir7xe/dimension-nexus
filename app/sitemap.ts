
import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const BASE_URL = "https://dimension-nexus.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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
      url: `${BASE_URL}${route}`,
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
        url: `${BASE_URL}/products/${encodeURIComponent(product.slug)}`,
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
