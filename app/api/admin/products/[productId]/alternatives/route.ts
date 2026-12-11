import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ productId: string }>;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

async function isAdmin() {
  return (await getAdminSession()) !== null;
}

async function findSourceProduct(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });
}

/**
 * GET
 * Returns the selected alternatives for an admin product.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

  if (!productId || productId.length > 100) {
    return jsonError("Invalid product ID.");
  }

  try {
    const product = await findSourceProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const alternatives = await prisma.productAlternative.findMany({
      where: {
        sourceProductId: productId,
      },
      include: {
        targetProduct: {
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            type: true,
            publishStatus: true,
            isVisible: true,
            logo: {
              select: {
                id: true,
                name: true,
                fileUrl: true,
                storageKey: true,
                mimeType: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [
        { displayOrder: "asc" },
        { createdAt: "asc" },
      ],
    });

    return NextResponse.json(
      {
        success: true,
        product,
        alternatives: alternatives.map((item) => ({
          id: item.id,
          displayOrder: item.displayOrder,
          createdAt: item.createdAt,
          product: item.targetProduct,
        })),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Admin alternatives loading failed:", error);

    return jsonError(
      "Could not load product alternatives.",
      500
    );
  }
}

/**
 * PUT
 * Replaces the complete alternatives list.
 *
 * JSON:
 * {
 *   "productIds": ["product_id_1", "product_id_2"]
 * }
 */
export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

  if (!productId || productId.length > 100) {
    return jsonError("Invalid product ID.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonError("Invalid alternatives data.");
  }

  const data = body as Record<string, unknown>;
  const rawIds = data.productIds;

  if (
    !Array.isArray(rawIds) ||
    !rawIds.every(
      (id) => typeof id === "string" && id.trim().length > 0
    )
  ) {
    return jsonError(
      "productIds must be an array of valid product IDs."
    );
  }

  const productIds = rawIds.map((id) => (id as string).trim());

  if (productIds.length > 20) {
    return jsonError(
      "একটি Product-এর জন্য সর্বোচ্চ ২০টি Alternative রাখা যাবে।"
    );
  }

  if (new Set(productIds).size !== productIds.length) {
    return jsonError(
      "একই Product একাধিকবার নির্বাচন করা যাবে না।"
    );
  }

  if (productIds.includes(productId)) {
    return jsonError(
      "একটি Product নিজেই নিজের Alternative হতে পারবে না।"
    );
  }

  try {
    const sourceProduct = await findSourceProduct(productId);

    if (!sourceProduct) {
      return jsonError("Product not found.", 404);
    }

    if (productIds.length > 0) {
      const selectedProducts = await prisma.product.findMany({
        where: {
          id: { in: productIds },
          publishStatus: "published",
          isVisible: true,
        },
        select: {
          id: true,
        },
      });

      if (selectedProducts.length !== productIds.length) {
        return jsonError(
          "এক বা একাধিক নির্বাচিত Product পাওয়া যায়নি অথবা সেটি Published নয়।"
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.productAlternative.deleteMany({
        where: {
          sourceProductId: productId,
        },
      });

      if (productIds.length > 0) {
        await tx.productAlternative.createMany({
          data: productIds.map((targetProductId, index) => ({
            sourceProductId: productId,
            targetProductId,
            displayOrder: index,
          })),
        });
      }
    });

    const alternatives = await prisma.productAlternative.findMany({
      where: {
        sourceProductId: productId,
      },
      include: {
        targetProduct: {
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            type: true,
            logo: {
              select: {
                id: true,
                name: true,
                fileUrl: true,
                storageKey: true,
                mimeType: true,
              },
            },
          },
        },
      },
      orderBy: {
        displayOrder: "asc",
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product alternatives updated successfully.",
        alternatives: alternatives.map((item) => ({
          id: item.id,
          displayOrder: item.displayOrder,
          product: item.targetProduct,
        })),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Admin alternatives update failed:", error);

    return jsonError(
      "Could not update product alternatives.",
      500
    );
  }
        }
      
