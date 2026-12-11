import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

function getVisitorId(value: string | null) {
  const visitorId = value?.trim() || "";

  if (
    visitorId.length < 8 ||
    visitorId.length > 100 ||
    !/^[a-zA-Z0-9_-]+$/.test(visitorId)
  ) {
    return null;
  }

  return visitorId;
}

async function findPublishedProduct(slug: string) {
  return prisma.product.findFirst({
    where: {
      slug,
      publishStatus: "published",
      isVisible: true,
    },
    select: {
      id: true,
      name: true,
    },
  });
}

/**
 * GET /api/products/[slug]/wishlist?visitorId=...
 * Returns whether this visitor has saved the product
 * and the total number of wishlist entries.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  const visitorId = getVisitorId(
    request.nextUrl.searchParams.get("visitorId")
  );

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const [savedItem, total] = await Promise.all([
      prisma.productWishlist.findUnique({
        where: {
          productId_visitorId: {
            productId: product.id,
            visitorId,
          },
        },
        select: { id: true },
      }),

      prisma.productWishlist.count({
        where: { productId: product.id },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        productId: product.id,
        isWishlisted: Boolean(savedItem),
        total,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Wishlist status loading failed:", error);

    return jsonError("Could not load wishlist status.", 500);
  }
}

/**
 * POST /api/products/[slug]/wishlist
 * Adds the product to this visitor's wishlist.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid wishlist data.", 400);
  }

  const visitorId = getVisitorId(
    (body as Record<string, unknown>).visitorId as string | null
  );

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    await prisma.productWishlist.upsert({
      where: {
        productId_visitorId: {
          productId: product.id,
          visitorId,
        },
      },
      create: {
        productId: product.id,
        visitorId,
      },
      update: {},
    });

    const total = await prisma.productWishlist.count({
      where: { productId: product.id },
    });

    return NextResponse.json(
      {
        success: true,
        isWishlisted: true,
        total,
        message: "Product added to your wishlist.",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Adding product to wishlist failed:", error);

    return jsonError("Could not add product to wishlist.", 500);
  }
}

/**
 * DELETE /api/products/[slug]/wishlist
 * Removes the product from this visitor's wishlist.
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid wishlist data.", 400);
  }

  const visitorId = getVisitorId(
    (body as Record<string, unknown>).visitorId as string | null
  );

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    await prisma.productWishlist.deleteMany({
      where: {
        productId: product.id,
        visitorId,
      },
    });

    const total = await prisma.productWishlist.count({
      where: { productId: product.id },
    });

    return NextResponse.json(
      {
        success: true,
        isWishlisted: false,
        total,
        message: "Product removed from your wishlist.",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Removing product from wishlist failed:", error);

    return jsonError("Could not remove product from wishlist.", 500);
  }
    }
