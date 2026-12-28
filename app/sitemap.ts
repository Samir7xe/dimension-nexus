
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
    "/fashion/getups",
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
            : route === "/fashion/getups"
              ? 0.85
              : 0.8,
    })
  );

  try {
    const [products, getups] = await Promise.all([
      prisma.product.findMany({
        where: {
          publishStatus: "published",
          isVisible: true,
        },
        select: {
          slug: true,
          updatedAt: true,
        },
        orderBy: {
          publishedAt: "desc",
        },
      }),

      prisma.fashionGetup.findMany({
        where: {
          isActive: true,
          products: {
            some: {
              product: {
                is: {
                  type: "FASHION",
                  publishStatus: "published",
                  isVisible: true,
                  category: {
                    is: {
                      scope: "FASHION",
                      isVisible: true,
                    },
                  },
                },
              },
            },
          },
        },
        select: {
          id: true,
          updatedAt: true,
        },
        orderBy: {
          updatedAt: "desc",
        },
      }),
    ]);

    const productEntries: MetadataRoute.Sitemap = products.map(
      (product) => ({
        url: `${BASE_URL}/products/${encodeURIComponent(product.slug)}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      })
    );

    const getupEntries: MetadataRoute.Sitemap = getups.map(
      (getup) => ({
        url: `${BASE_URL}/fashion/getups/${encodeURIComponent(getup.id)}`,
        lastModified: getup.updatedAt,
        changeFrequency: "weekly",
        priority: 0.75,
      })
    );

    return [
      ...staticEntries,
      ...productEntries,
      ...getupEntries,
    ];
  } catch (error) {
    console.error("Sitemap generation failed:", error);
    return staticEntries;
  }
}
