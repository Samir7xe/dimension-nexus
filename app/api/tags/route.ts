import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseLimit(value: string | null) {
  if (!value) return 100;

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return 100;
  }

  return Math.min(parsed, 200);
}

/**
 * GET /api/tags
 *
 * Returns tags currently assigned to published and visible products.
 *
 * Optional query parameters:
 * q     - Search tags by name.
 * limit - Maximum number of tags (1-200).
 */
export async function GET(request: NextRequest) {
  const query = (
    request.nextUrl.searchParams.get("q") || ""
  ).trim();

  if (query.length > 40) {
    return NextResponse.json(
      {
        success: false,
        message: "Tag search query is too long.",
      },
      { status: 400 }
    );
  }

  const limit = parseLimit(
    request.nextUrl.searchParams.get("limit")
  );

  try {
    const tags = await prisma.productTag.findMany({
      where: {
        ...(query
          ? {
              name: {
                contains: query,
                mode: "insensitive",
              },
            }
          : {}),
        products: {
          some: {
            product: {
              publishStatus: "published",
              isVisible: true,
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        products: {
          where: {
            product: {
              publishStatus: "published",
              isVisible: true,
            },
          },
          select: {
            productId: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
      take: limit,
    });

    const result = tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      productCount: tag.products.length,
    }));

    return NextResponse.json(
      {
        success: true,
        total: result.length,
        tags: result,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Public product tags loading failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load product tags.",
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
