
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
    const [products, fashionCollections] = await Promise.all([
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

      prisma.fashionCollection.findMany({
        where: {
          isActive: true,
          products: {
            some: {
              product: {
                is: {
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
          slug: true,
          updatedAt: true,
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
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

    const collectionEntries: MetadataRoute.Sitemap =
      fashionCollections.map((collection) => ({
        url: `${BASE_URL}/fashion/collections/${encodeURIComponent(
          collection.slug
        )}`,
        lastModified: collection.updatedAt,
        changeFrequency: "weekly",
        priority: 0.75,
      }));

    return [
      ...staticEntries,
      ...collectionEntries,
      ...productEntries,
    ];
  } catch (error) {
    console.error("Sitemap generation failed:", error);
    return staticEntries;
  }
}
