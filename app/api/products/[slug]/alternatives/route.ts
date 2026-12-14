
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

const publicSellerFilter = {
  OR: [
    { sellerId: null },
    {
      seller: {
        is: {
          status: "APPROVED" as const,
          isActive: true,
        },
      },
    },
  ],
};

/**
 * GET /api/products/[slug]/alternatives
 *
 * Returns published and visible alternative products
 * from approved and active sellers only.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (
    !slug ||
    slug.length > 140 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    return jsonError("Invalid product slug.");
  }

  try {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
        ...publicSellerFilter,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const alternatives = await prisma.productAlternative.findMany({
      where: {
        sourceProductId: product.id,
        targetProduct: {
          is: {
            publishStatus: "published",
            isVisible: true,
            ...publicSellerFilter,
          },
        },
      },
      select: {
        id: true,
        displayOrder: true,
        targetProduct: {
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            type: true,
            isFeatured: true,
            isVerified: true,
            pricingModel: true,
            platforms: true,
            logo: {
              select: {
                id: true,
                name: true,
                fileUrl: true,
                storageKey: true,
                mimeType: true,
                mediaType: true,
                altText: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            _count: {
              select: {
                reviews: {
                  where: {
                    status: "APPROVED",
                  },
                },
              },
            },
            reviews: {
              where: {
                status: "APPROVED",
              },
              select: {
                rating: true,
              },
            },
          },
        },
      },
      orderBy: [
        {
          displayOrder: "asc",
        },
        {
          createdAt: "asc",
        },
      ],
      take: 20,
    });

    const result = alternatives.map((item) => {
      const ratings = item.targetProduct.reviews;
      const totalRatings = ratings.length;

      const averageRating =
        totalRatings > 0
          ? Number(
              (
                ratings.reduce(
                  (total, review) => total + review.rating,
                  0
                ) / totalRatings
              ).toFixed(1)
            )
          : null;

      const {
        reviews: _reviews,
        ...targetProduct
      } = item.targetProduct;

      return {
        id: item.id,
        displayOrder: item.displayOrder,
        product: {
          ...targetProduct,
          averageRating,
          totalRatings,
        },
      };
    });

    return NextResponse.json(
      {
        success: true,
        source: product,
        total: result.length,
        alternatives: result,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Public alternatives loading failed:", error);

    return jsonError(
      "Could not load alternative products.",
      500
    );
  }
}
