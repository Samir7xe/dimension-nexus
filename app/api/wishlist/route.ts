
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getVisitorId(value: string | null) {
  const id = value?.trim() || "";

  if (
    id.length < 8 ||
    id.length > 100 ||
    !/^[a-zA-Z0-9_-]+$/.test(id)
  ) {
    return null;
  }

  return id;
}

export async function GET(request: NextRequest) {
  const visitorId = getVisitorId(
    request.nextUrl.searchParams.get("visitorId")
  );

  if (!visitorId) {
    return NextResponse.json(
      { success: false, message: "A valid visitor ID is required." },
      { status: 400 }
    );
  }

  const requestedPage = Number(
    request.nextUrl.searchParams.get("page") || 1
  );

  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.floor(requestedPage)
      : 1;

  const limit = 24;

  try {
    const where = {
      visitorId,
      product: {
        publishStatus: "published" as const,
        isVisible: true,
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
      },
    };

    const [items, total] = await Promise.all([
      prisma.productWishlist.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          createdAt: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              shortDescription: true,
              type: true,
              pricingModel: true,
              isVerified: true,
              isFeatured: true,
              category: {
                select: {
                  name: true,
                  slug: true,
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
            },
          },
        },
      }),

      prisma.productWishlist.count({ where }),
    ]);

    return NextResponse.json(
      {
        success: true,
        items: items.map((item) => ({
          id: item.id,
          savedAt: item.createdAt,
          product: {
            ...item.product,
            tags: item.product.tags.map((entry) => entry.tag),
          },
        })),
        total,
        page,
        limit,
        hasMore: page * limit < total,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Wishlist loading failed:", error);

    return NextResponse.json(
      { success: false, message: "Could not load your wishlist." },
      { status: 500 }
    );
  }
}
