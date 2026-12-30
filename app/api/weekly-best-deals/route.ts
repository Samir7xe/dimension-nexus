import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

async function getAssetUrl(asset: {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
  mediaType: string;
}) {
  if (asset.mediaType !== "IMAGE") {
    return "";
  }

  if (asset.folder === "product-media" && asset.storageKey) {
    return `/api/media/${encodeURIComponent(asset.id)}`;
  }

  if (!asset.storageKey && isSafeHttpUrl(asset.fileUrl)) {
    return asset.fileUrl;
  }

  return "";
}

export async function GET() {
  try {
    const now = new Date();

    const categories = await prisma.category.findMany({
      where: {
        scope: "WEEKLY_OFFER",
        isVisible: true,
        weeklyOfferProducts: {
          some: {
            isEnabled: true,
            endsAt: {
              gt: now,
            },
            product: {
              type: "FASHION",
              publishStatus: "published",
              isVisible: true,
            },
          },
        },
      },
      orderBy: [
        { displayOrder: "asc" },
        { name: "asc" },
      ],
      select: {
        id: true,
        name: true,
        weeklyOfferProducts: {
          where: {
            isEnabled: true,
            endsAt: {
              gt: now,
            },
            product: {
              type: "FASHION",
              publishStatus: "published",
              isVisible: true,
            },
          },
          orderBy: [
            { createdAt: "desc" },
          ],
          select: {
            id: true,
            endsAt: true,
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                shortDescription: true,
                sellingPrice: true,
                originalPrice: true,
                currency: true,
                logo: {
                  select: {
                    id: true,
                    fileUrl: true,
                    storageKey: true,
                    folder: true,
                    mediaType: true,
                  },
                },
                mediaItems: {
                  orderBy: {
                    displayOrder: "asc",
                  },
                  select: {
                    id: true,
                    displayOrder: true,
                    media: {
                      select: {
                        id: true,
                        fileUrl: true,
                        storageKey: true,
                        folder: true,
                        mediaType: true,
                        altText: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const formattedCategories = await Promise.all(
      categories.map(async (category) => {
        const products = await Promise.all(
          category.weeklyOfferProducts.map(async (assignment) => {
            const product = assignment.product;

            const logo = product.logo
              ? {
                  id: product.logo.id,
                  fileUrl: await getAssetUrl(product.logo),
                }
              : null;

            const mediaItems = await Promise.all(
              product.mediaItems.map(async (item) => ({
                id: item.id,
                displayOrder: item.displayOrder,
                media: {
                  id: item.media.id,
                  fileUrl: await getAssetUrl(item.media),
                  altText: item.media.altText,
                },
              }))
            );

            return {
              id: product.id,
              name: product.name,
              slug: product.slug,
              description: product.description,
              shortDescription: product.shortDescription,
              sellingPrice: product.sellingPrice?.toString() ?? null,
              originalPrice: product.originalPrice?.toString() ?? null,
              currency: product.currency,
              logo,
              mediaItems,
              offerEndsAt: assignment.endsAt,
            };
          })
        );

        return {
          id: category.id,
          name: category.name,
          products,
        };
      })
    );

    return NextResponse.json(
      {
        success: true,
        categories: formattedCategories,
        categoryCount: formattedCategories.length,
        productCount: formattedCategories.reduce(
          (total, category) => total + category.products.length,
          0
        ),
      },
      {
        status: 200,
        headers: CACHE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Weekly Best Deals API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Weekly Best Deals could not be loaded.",
        categories: [],
        categoryCount: 0,
        productCount: 0,
      },
      {
        status: 500,
        headers: CACHE_HEADERS,
      }
    );
  }
}
