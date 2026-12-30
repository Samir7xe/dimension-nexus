
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  Prisma,
  ProductType,
} from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { redisGet, redisSet } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const PRODUCT_TYPES = [
  "ANDROID_APK",
  "PLAY_STORE_APP",
  "WEBSITE",
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
] as const;

const FREE_VALUES = [
  "FREE",
  "free",
  "Free",
  "FREEWARE",
  "freeware",
];

const PUBLIC_CACHE_CONTROL =
  "no-store, no-cache, must-revalidate, max-age=0";

const ERROR_CACHE_CONTROL = "no-store, max-age=0";

const REDIS_CACHE_TTL_SECONDS = 30;

type ProductTypeValue = (typeof PRODUCT_TYPES)[number];

type MediaAssetInput = {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
  altText: string | null;
  mediaType: string;
};

function getParam(params: URLSearchParams, key: string) {
  return (params.get(key) || "").trim();
}

function getBoolean(value: string) {
  return value === "true" || value === "1";
}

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

function isValidProductType(
  value: string
): value is ProductTypeValue {
  return PRODUCT_TYPES.includes(value as ProductTypeValue);
}

function getPublicProductFilter(
  type?: ProductTypeValue
): Prisma.ProductWhereInput {
  return {
    publishStatus: "published",
    isVisible: true,
    ...(type ? { type: type as ProductType } : {}),
  };
}

function getDiscountPercent(
  sellingPrice: string | null,
  originalPrice: string | null
): number | null {
  if (!sellingPrice || !originalPrice) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    original <= 0 ||
    selling < 0 ||
    original <= selling
  ) {
    return null;
  }

  return Math.round(
    ((original - selling) / original) * 100
  );
}

function getProductsCacheKey(params: URLSearchParams) {
  const normalizedEntries = Array.from(params.entries()).sort(
    ([keyA, valueA], [keyB, valueB]) =>
      keyA.localeCompare(keyB) || valueA.localeCompare(valueB)
  );

  const queryHash = createHash("sha256")
    .update(JSON.stringify(normalizedEntries))
    .digest("hex");

  return `products:public:v1:${queryHash}`;
}

function getProductsResponseHeaders() {
  return {
    "Cache-Control": PUBLIC_CACHE_CONTROL,
    "Pragma": "no-cache",
    "Expires": "0",
  };
}

async function getAssetUrl(asset: MediaAssetInput) {
  if (asset.mediaType !== "IMAGE") {
    return "";
  }

  if (
    asset.folder === "product-media" &&
    asset.storageKey
  ) {
    return `/api/media/${encodeURIComponent(asset.id)}`;
  }

  if (!asset.storageKey && isSafeHttpUrl(asset.fileUrl)) {
    return asset.fileUrl;
  }

  return "";
}

async function getProductFacets(
  selectedType: ProductTypeValue | null,
  selectedCategory: string
) {
  const publicFilter = getPublicProductFilter(
    selectedType || undefined
  );

  const categorySelect = {
    id: true,
    name: true,
    slug: true,
  } satisfies Prisma.CategorySelect;

  const categoryOrder = [
    { displayOrder: "asc" },
    { name: "asc" },
  ] satisfies Prisma.CategoryOrderByWithRelationInput[];

  const categoryQueries = [
    prisma.category.findMany({
      where: {
        isVisible: true,
        products: {
          some: publicFilter,
        },
      },
      select: categorySelect,
      orderBy: categoryOrder,
    }),

    ...PRODUCT_TYPES.map((productType) =>
      prisma.category.findMany({
        where: {
          isVisible: true,
          products: {
            some: getPublicProductFilter(productType),
          },
        },
        select: categorySelect,
        orderBy: categoryOrder,
      })
    ),
  ];

  const [allCategories, ...typeCategories] =
    await Promise.all(categoryQueries);

  const categoriesByType: Record<
    string,
    {
      id: string;
      name: string;
      slug: string;
    }[]
  > = {
    all: allCategories,
  };

  PRODUCT_TYPES.forEach((productType, index) => {
    categoriesByType[productType] =
      typeCategories[index];
  });

  const subcategories = selectedCategory
    ? await prisma.subcategory.findMany({
        where: {
          isVisible: true,
          category: {
            slug: selectedCategory,
            isVisible: true,
          },
          products: {
            some: publicFilter,
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
        },
        orderBy: [
          { displayOrder: "asc" },
          { name: "asc" },
        ],
      })
    : [];

  return {
    categories: allCategories,
    categoriesByType,
    subcategories,
  };
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const search = getParam(params, "q").slice(0, 100);

    const category = getParam(
      params,
      "category"
    ).slice(0, 100);

    const subcategory = getParam(
      params,
      "subcategory"
    ).slice(0, 100);

    const requestedType = getParam(
      params,
      "type"
    ).toUpperCase();

    const platform = getParam(params, "platform").slice(0, 50);

    const pricing = getParam(params, "pricing").toLowerCase();

    const featured = getParam(params, "featured");
    const verified = getParam(params, "verified");

    const sort = getParam(params, "sort").toLowerCase();

    // Optional Product dropdown selection.
    // The complete dropdown list remains independent.
    const selectedProductSlug = getParam(
      params,
      "product"
    ).slice(0, 160);

    // Homepage can skip filter facets for faster product loading.
    const includeFacets = getParam(params, "facets") !== "false";

    const requestedPage = Number(
      params.get("page") || 1
    );

    const requestedLimit = Number(
      params.get("limit") || 24
    );

    const page =
      Number.isFinite(requestedPage) &&
      requestedPage > 0
        ? Math.min(Math.floor(requestedPage), 100000)
        : 1;

    const limit =
      Number.isFinite(requestedLimit) &&
      requestedLimit > 0
        ? Math.min(Math.floor(requestedLimit), 100)
        : 24;

    const selectedType = isValidProductType(requestedType)
      ? requestedType
      : null;

    // Each distinct query gets its own Redis cache entry.
    const cacheKey = getProductsCacheKey(params);

    try {
      const cachedResponse = await redisGet<unknown>(cacheKey);

      if (cachedResponse !== null) {
        return NextResponse.json(cachedResponse, {
          status: 200,
          headers: getProductsResponseHeaders(),
        });
      }
    } catch {
      // Redis failure must never prevent database loading.
    }

    const where: Prisma.ProductWhereInput =
      getPublicProductFilter(selectedType || undefined);

    if (search) {
      const searchConditions: Prisma.ProductWhereInput[] = [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          shortDescription: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          developerName: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          tags: {
            some: {
              tag: {
                name: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          },
        },
      ];

      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: searchConditions,
        },
      ];
    }

    if (category) {
      where.category = {
        slug: category,
        isVisible: true,
      };
    }

    if (subcategory) {
      where.subcategory = {
        slug: subcategory,
        isVisible: true,
      };
    }

    if (platform) {
      where.platforms = {
        has: platform,
      };
    }

    if (pricing === "free") {
      where.pricingModel = {
        in: FREE_VALUES,
      };
    } else if (pricing === "paid") {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          pricingModel: {
            notIn: FREE_VALUES,
            not: null,
          },
        },
      ];
    }

    if (
      ["true", "1", "false", "0"].includes(featured)
    ) {
      where.isFeatured = getBoolean(featured);
    }

    if (
      ["true", "1", "false", "0"].includes(verified)
    ) {
      where.isVerified = getBoolean(verified);
    }

    // Keep the complete filtered product set for dropdown options.
    // Apply the selected slug only to the visible Product Grid query.
    const productWhere: Prisma.ProductWhereInput =
      selectedProductSlug
        ? {
            AND: [
              where,
              {
                slug: selectedProductSlug,
              },
            ],
          }
        : where;

    let orderBy: Prisma.ProductOrderByWithRelationInput[];

    switch (sort) {
      case "newest":
        orderBy = [
          { publishedAt: "desc" },
          { createdAt: "desc" },
        ];
        break;

      case "oldest":
        orderBy = [
          { publishedAt: "asc" },
          { createdAt: "asc" },
        ];
        break;

      case "name":
        orderBy = [{ name: "asc" }];
        break;

      case "trending":
        orderBy = [
          {
            views: {
              _count: "desc",
            },
          },
          {
            publishedAt: "desc",
          },
        ];
        break;

      case "popular":
        orderBy = [
          {
            downloadEvents: {
              _count: "desc",
            },
          },
          {
            views: {
              _count: "desc",
            },
          },
        ];
        break;

      default:
        orderBy = [
          { displayOrder: "asc" },
          { priority: "desc" },
          { publishedAt: "desc" },
          { createdAt: "desc" },
        ];
    }

    const skip = (page - 1) * limit;

    const [
      products,
      total,
      facets,
      productOptions,
    ] = await Promise.all([
      prisma.product.findMany({
        where: productWhere,

        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          shortDescription: true,
          type: true,
          customType: true,
          packageName: true,
          isFeatured: true,
          isVerified: true,
          displayOrder: true,
          priority: true,
          websiteUrl: true,
          accessUrl: true,
          developerName: true,
          developerUrl: true,
          documentationUrl: true,
          supportUrl: true,
          platforms: true,
          systemRequirements: true,
          pricingModel: true,
          licenseType: true,

          sellingPrice: true,
          originalPrice: true,
          currency: true,

          publishedAt: true,

          weeklyOffer: {
            select: {
              isEnabled: true,
              endsAt: true,
            },
          },

          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },

          subcategory: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },

          logo: {
            select: {
              id: true,
              name: true,
              fileUrl: true,
              mimeType: true,
              mediaType: true,
              altText: true,
              storageKey: true,
              folder: true,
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
                  name: true,
                  fileName: true,
                  fileUrl: true,
                  storageKey: true,
                  folder: true,
                  mimeType: true,
                  mediaType: true,
                  altText: true,
                },
              },
            },
          },

          downloadConfig: {
            select: {
              mode: true,
              apkUrl: true,
              playStoreUrl: true,
              comingSoonMessage: true,
              isEnabled: true,
            },
          },

          tags: {
            select: {
              tag: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },

          _count: {
            select: {
              reviews: {
                where: {
                  status: "APPROVED",
                },
              },
              views: true,
              downloadEvents: true,
              wishlists: true,
            },
          },
        },

        orderBy,
        skip,
        take: limit,
      }),

      prisma.product.count({
        where: productWhere,
      }),

      includeFacets
        ? getProductFacets(selectedType, category)
        : Promise.resolve(null),

      // Complete lightweight list for the Product dropdown.
      // Independent of the paginated Product Grid and selection.
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
        },
        orderBy: [
          { name: "asc" },
          { createdAt: "desc" },
        ],
      }),
    ]);

    const productIds = products.map((product) => product.id);

    const ratingGroups =
      productIds.length > 0
        ? await prisma.productReview.groupBy({
            by: ["productId"],

            where: {
              productId: {
                in: productIds,
              },
              status: "APPROVED",
            },

            _avg: {
              rating: true,
            },

            _count: {
              rating: true,
            },
          })
        : [];

    const ratingMap = new Map(
      ratingGroups.map((item) => [
        item.productId,
        {
          average: item._avg.rating
            ? Number(item._avg.rating.toFixed(1))
            : 0,
          count: item._count.rating,
        },
      ])
    );

    const formattedProducts = await Promise.all(
      products.map(async (product) => {
        const sellingPrice =
          product.sellingPrice?.toString() ?? null;

        const originalPrice =
          product.originalPrice?.toString() ?? null;

        const logo = product.logo
          ? {
              ...product.logo,
              fileUrl: await getAssetUrl(product.logo),
            }
          : null;

        const mediaItems = await Promise.all(
          product.mediaItems.map(async (item) => ({
            id: item.id,
            displayOrder: item.displayOrder,
            media: {
              ...item.media,
              fileUrl: await getAssetUrl(item.media),
            },
          }))
        );

        return {
          ...product,

          weeklyOfferActive: Boolean(
            product.weeklyOffer?.isEnabled &&
            product.weeklyOffer.endsAt &&
            product.weeklyOffer.endsAt.getTime() > Date.now()
          ),

          sellingPrice,
          originalPrice,

          discountPercent: getDiscountPercent(
            sellingPrice,
            originalPrice
          ),

          logo,
          mediaItems,

          tags: product.tags.map((item) => item.tag),

          rating: ratingMap.get(product.id) || {
            average: 0,
            count: 0,
          },
        };
      })
    );

    const responseData = {
      success: true,
      count: formattedProducts.length,
      total,
      page,
      limit,

      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total,

      filters: {
        q: search || null,
        category: category || null,
        subcategory: subcategory || null,
        type: selectedType,
        product: selectedProductSlug || null,
        platform: platform || null,
        pricing: pricing || null,
        sort: sort || "default",
      },

      facets,

      // All matching public products for the Product dropdown.
      // Only id, name and slug are returned to keep this lightweight.
      productOptions,

      products: formattedProducts,
    };

    // Redis is optional. A cache-write failure must not break the API.
    try {
      await redisSet(
        cacheKey,
        responseData,
        REDIS_CACHE_TTL_SECONDS
      );
    } catch {
      // Continue normally if Redis is unavailable.
    }

    return NextResponse.json(responseData, {
      status: 200,
      headers: getProductsResponseHeaders(),
    });
  } catch (error) {
    console.error("Public products API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Products could not be loaded.",
        products: [],
        productOptions: [],
        count: 0,
        total: 0,
      },
      {
        status: 500,
        headers: {
          "Cache-Control": ERROR_CACHE_CONTROL,
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  }
}
