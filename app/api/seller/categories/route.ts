import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

/**
 * GET /api/seller/categories
 *
 * Without categoryId:
 * Returns all visible categories.
 *
 * With categoryId:
 * Returns visible subcategories belonging to that category.
 */
export async function GET(request: NextRequest) {
  try {
    const categoryId =
      request.nextUrl.searchParams.get("categoryId")?.trim() || "";

    if (categoryId.length > 100) {
      return json(
        {
          success: false,
          message: "Invalid category ID.",
        },
        400
      );
    }

    // Return subcategories for a selected visible category.
    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: categoryId,
          isVisible: true,
        },
        select: {
          id: true,
        },
      });

      if (!category) {
        return json(
          {
            success: false,
            message: "Selected category is unavailable.",
          },
          404
        );
      }

      const subcategories = await prisma.subcategory.findMany({
        where: {
          categoryId,
          isVisible: true,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          categoryId: true,
        },
        orderBy: [
          { displayOrder: "asc" },
          { name: "asc" },
        ],
      });

      return json({
        success: true,
        categoryId,
        subcategories,
      });
    }

    // Return all visible categories.
    const categories = await prisma.category.findMany({
      where: {
        isVisible: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        subcategories: {
          where: {
            isVisible: true,
          },
          select: {
            id: true,
            name: true,
            slug: true,
            categoryId: true,
          },
          orderBy: [
            { displayOrder: "asc" },
            { name: "asc" },
          ],
        },
      },
      orderBy: [
        { displayOrder: "asc" },
        { name: "asc" },
      ],
    });

    return json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error("Seller category list failed:", error);

    return json(
      {
        success: false,
        message: "Could not load product categories.",
      },
      500
    );
  }
}
