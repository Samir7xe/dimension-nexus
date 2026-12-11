
import { NextRequest, NextResponse } from "next/server";
import { Prisma, ProductType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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

const FREE_VALUES = ["FREE", "free", "Free", "FREEWARE", "freeware"];

function getParam(params: URLSearchParams, key: string) {
  return (params.get(key) || "").trim();
}

function getBoolean(value: string) {
  return value === "true" || value === "1";
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const search = getParam(params, "q").slice(0, 100);
    const category = getParam(params, "category").slice(0, 100);
    const subcategory = getParam(params, "subcategory").slice(0, 100);
    const type = getParam(params, "type").toUpperCase();
    const platform = getParam(params, "platform").slice(0, 50);
    const pricing = getParam(params, "pricing").toLowerCase();
    const featured = getParam(params, "featured");
    const verified = getParam(params, "verified");
    const sort = getParam(params, "sort").toLowerCase();

    const requestedPage = Number(params.get("page") || 1);
    const requestedLimit = Number(params.get("limit") || 24);

    const page =
      Number.isFinite(requestedPage) && requestedPage > 0
        ? Math.floor(requestedPage)
        : 1;

    const limit =
      Number.isFinite(requestedLimit) && requestedLimit > 0
        ? Math.min(Math.floor(requestedLimit), 100)
        : 24;

    const where: Prisma.ProductWhereInput = {
      publishStatus: "published",
      isVisible: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { shortDescription: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { developerName: { contains: search, mode: "insensitive" } },
        {
          tags: {
            some: {
              tag: {
                name: { contains: search, mode: "insensitive" },
              },
            },
          },
        },
      ];
    }

    if (category) {
      where.category = { slug: category };
    }

    if (subcategory) {
      where.subcategory = { slug: subcategory };
    }

    if (type && PRODUCT_TYPES.includes(type as (typeof PRODUCT_TYPES)[number])) {
      where.type = type as ProductType;
    }

    if (platform) {
      where.platforms = { has: platform };
    }

    if (pricing === "free") {
      where.pricingModel = { in: FREE_VALUES };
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

    if (featured) {
      where.isFeatured = getBoolean(featured);
    }

    if (verified) {
      where.isVerified = getBoolean(verified);
    }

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
          { views: { _count: "desc" } },
          { publishedAt: "desc" },
        ];
        break;

      case "popular":
        orderBy = [
          { downloadEvents: { _count: "desc" } },
          { views: { _count: "desc" } },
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

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          shortDescription: true,
          type: true,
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
          publishedAt: true,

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
                where: { status: "APPROVED" },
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

      prisma.product.count({ where }),
    ]);

    const productIds = products.map((product) => product.id);

    const ratingGroups =
      productIds.length > 0
        ? await prisma.productReview.groupBy({
            by: ["productId"],
            where: {
              productId: { in: productIds },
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

    const formattedProducts = products.map((product) => ({
      ...product,
      tags: product.tags.map((item) => item.tag),
      rating: ratingMap.get(product.id) || {
        average: 0,
        count: 0,
      },
    }));

    return NextResponse.json(
      {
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
          type: type || null,
          platform: platform || null,
          pricing: pricing || null,
          sort: sort || "default",
        },
        products: formattedProducts,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Public products API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Products could not be loaded.",
        products: [],
        count: 0,
        total: 0,
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
