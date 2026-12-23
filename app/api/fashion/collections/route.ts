
import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type PublicImage = {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
  altText: string | null;
};

function getSafeExternalImageUrl(value: string) {
  try {
    const url = new URL(value);

    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Storage-backed images are delivered through the public media API.
 * This supports Cloudflare R2 and legacy Supabase media records.
 */
function getImageUrl(image: PublicImage | null) {
  if (!image) return null;

  if (
    image.storageKey &&
    image.folder === "product-media"
  ) {
    return `/api/media/${encodeURIComponent(image.id)}`;
  }

  if (!image.storageKey) {
    return getSafeExternalImageUrl(image.fileUrl);
  }

  return null;
}

/**
 * Fashion products can belong to any visible category
 * whose scope is FASHION.
 *
 * Do not hardcode a single category slug such as "fashion".
 */
const PUBLIC_PRODUCT_FILTER: Prisma.ProductWhereInput = {
  publishStatus: "published",
  isVisible: true,
  category: {
    is: {
      scope: "FASHION",
      isVisible: true,
    },
  },
};

const PUBLIC_PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  type: true,
  displayOrder: true,
  fashionAffiliateUrl: true,
  sellingPrice: true,
  originalPrice: true,
  currency: true,

  logo: {
    select: {
      id: true,
      fileUrl: true,
      storageKey: true,
      folder: true,
      altText: true,
    },
  },

  mediaItems: {
    orderBy: {
      displayOrder: "asc",
    },
    take: 5,
    select: {
      media: {
        select: {
          id: true,
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
    },
  },

  fashionColorImages: {
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      colorName: true,
      displayOrder: true,
      media: {
        select: {
          id: true,
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

type PublicFashionProduct = Prisma.ProductGetPayload<{
  select: typeof PUBLIC_PRODUCT_SELECT;
}>;

async function serializeProduct(
  product: PublicFashionProduct,
  displayOrder: number
) {
  const image = getImageUrl(product.logo);

  const gallery = product.mediaItems
    .map((item) => ({
      fileUrl: getImageUrl(item.media),
      altText: item.media.altText,
    }))
    .filter(
      (
        item
      ): item is {
        fileUrl: string;
        altText: string | null;
      } => item.fileUrl !== null
    );

  const colorGallery = product.fashionColorImages
    .map((colorImage) => ({
      id: colorImage.id,
      colorName: colorImage.colorName,
      displayOrder: colorImage.displayOrder,
      fileUrl: getImageUrl(colorImage.media),
      altText:
        colorImage.media.altText ||
        `${product.name} - ${colorImage.colorName}`,
    }))
    .filter(
      (
        item
      ): item is {
        id: string;
        colorName: string;
        displayOrder: number;
        fileUrl: string;
        altText: string;
      } => item.fileUrl !== null
    );

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    type: product.type,
    shopUrl: product.fashionAffiliateUrl || null,

    sellingPrice:
      product.sellingPrice === null
        ? null
        : Number(product.sellingPrice),

    originalPrice:
      product.originalPrice === null
        ? null
        : Number(product.originalPrice),

    currency: product.currency || "INR",

    image,
    imageAlt: product.logo?.altText || product.name,

    gallery,
    colorGallery,
    displayOrder,
  };
}

export async function GET() {
  try {
    const [
      collections,
      allProducts,
      fashionCategories,
    ] = await Promise.all([
      // Keep the existing Fashion Collection system unchanged.
      prisma.fashionCollection.findMany({
        where: {
          isActive: true,
          products: {
            some: {
              product: {
                is: PUBLIC_PRODUCT_FILTER,
              },
            },
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          displayOrder: true,

          products: {
            where: {
              product: {
                is: PUBLIC_PRODUCT_FILTER,
              },
            },
            select: {
              displayOrder: true,
              product: {
                select: PUBLIC_PRODUCT_SELECT,
              },
            },
            orderBy: [
              { displayOrder: "asc" },
              { createdAt: "asc" },
            ],
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),

      // Return all published and visible Fashion products.
      prisma.product.findMany({
        where: PUBLIC_PRODUCT_FILTER,
        select: PUBLIC_PRODUCT_SELECT,
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),

      // Fetch every visible Fashion category, not just one
      // category with the slug "fashion".
      prisma.category.findMany({
        where: {
          scope: "FASHION",
          isVisible: true,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          displayOrder: true,

          products: {
            where: {
              ...PUBLIC_PRODUCT_FILTER,
              subcategoryId: null,
            },
            select: PUBLIC_PRODUCT_SELECT,
            orderBy: [
              { displayOrder: "asc" },
              { createdAt: "asc" },
            ],
          },

          subcategories: {
            where: {
              isVisible: true,
              products: {
                some: {
                  isVisible: true,
                  publishStatus: "published",
                  category: {
                    is: {
                      scope: "FASHION",
                      isVisible: true,
                    },
                  },
                },
              },
            },
            select: {
              id: true,
              name: true,
              slug: true,
              description: true,
              displayOrder: true,

              products: {
                where: PUBLIC_PRODUCT_FILTER,
                select: PUBLIC_PRODUCT_SELECT,
                orderBy: [
                  { displayOrder: "asc" },
                  { createdAt: "asc" },
                ],
              },
            },
            orderBy: [
              { displayOrder: "asc" },
              { createdAt: "asc" },
            ],
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),
    ]);

    // Keep the existing collection response for older consumers.
    const collectionResult = await Promise.all(
      collections.map(async (collection) => {
        const products = await Promise.all(
          collection.products.map((item) =>
            serializeProduct(
              item.product,
              item.displayOrder
            )
          )
        );

        return {
          id: collection.id,
          name: collection.name,
          slug: collection.slug,
          description: collection.description,
          displayOrder: collection.displayOrder,
          products,
        };
      })
    );

    const products = await Promise.all(
      allProducts.map((product) =>
        serializeProduct(
          product,
          product.displayOrder
        )
      )
    );

    // Build sections for every Fashion category
    // and its corresponding subcategories.
    const categorySections = (
      await Promise.all(
        fashionCategories.map(async (category) => {
          const sections = [];

          // Products directly assigned to the main category.
          if (category.products.length > 0) {
            sections.push({
              id: category.id,
              name: category.name,
              slug: category.slug,
              description: null,
              displayOrder: category.displayOrder,
              products: await Promise.all(
                category.products.map((product) =>
                  serializeProduct(
                    product,
                    product.displayOrder
                  )
                )
              ),
            });
          }

          // Products assigned to each subcategory.
          const subcategorySections = await Promise.all(
            category.subcategories.map(async (subcategory) => ({
              id: subcategory.id,
              name: subcategory.name,
              slug: subcategory.slug,
              description: subcategory.description,
              displayOrder: subcategory.displayOrder,
              products: await Promise.all(
                subcategory.products.map((product) =>
                  serializeProduct(
                    product,
                    product.displayOrder
                  )
                )
              ),
            }))
          );

          sections.push(...subcategorySections);

          return sections;
        })
      )
    ).flat();

    return NextResponse.json(
      {
        success: true,
        collections: collectionResult,
        categories: categorySections,
        products,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch (error) {
    console.error(
      "Public Fashion collections API failed:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Fashion products could not be loaded.",
        collections: [],
        categories: [],
        products: [],
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }
}
