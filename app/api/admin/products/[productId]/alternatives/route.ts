
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

type RouteContext = {
  params: Promise<{ productId: string }>;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

function jsonSuccess(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

async function isAdmin() {
  return (await getAdminSession()) !== null;
}

async function getProductId(context: RouteContext) {
  const { productId } = await context.params;

  if (
    typeof productId !== "string" ||
    !productId.trim() ||
    productId.length > 100
  ) {
    return null;
  }

  return productId.trim();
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

function parseProductIds(value: unknown): {
  ids: string[] | null;
  error: string | null;
} {
  if (!Array.isArray(value)) {
    return {
      ids: null,
      error: "productIds must be an array of valid product IDs.",
    };
  }

  if (
    !value.every(
      (id) =>
        typeof id === "string" &&
        id.trim().length > 0 &&
        id.trim().length <= 100
    )
  ) {
    return {
      ids: null,
      error: "productIds contains an invalid Product ID.",
    };
  }

  const ids = value.map((id) => id.trim());

  if (ids.length > 20) {
    return {
      ids: null,
      error:
        "একটি Product-এর জন্য সর্বোচ্চ ২০টি Alternative রাখা যাবে।",
    };
  }

  if (new Set(ids).size !== ids.length) {
    return {
      ids: null,
      error:
        "একই Product একাধিকবার নির্বাচন করা যাবে না।",
    };
  }

  return {
    ids,
    error: null,
  };
}

const adminAlternativeSelect = {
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
} as const;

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

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid product ID.");
  }

  try {
    const product = await findSourceProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const alternatives =
      await prisma.productAlternative.findMany({
        where: {
          sourceProductId: productId,
        },
        include: {
          targetProduct: {
            select: adminAlternativeSelect,
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      });

    return jsonSuccess({
      product,
      alternatives: alternatives.map((item) => ({
        id: item.id,
        displayOrder: item.displayOrder,
        createdAt: item.createdAt,
        product: item.targetProduct,
      })),
    });
  } catch (error) {
    console.error(
      "Admin alternatives loading failed:",
      error
    );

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

  const productId = await getProductId(context);

  if (!productId) {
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

  const parsed = parseProductIds(data.productIds);

  if (parsed.error || !parsed.ids) {
    return jsonError(
      parsed.error || "Invalid alternatives data."
    );
  }

  const productIds = parsed.ids;

  if (productIds.includes(productId)) {
    return jsonError(
      "একটি Product নিজেই নিজের Alternative হতে পারবে না।"
    );
  }

  try {
    const sourceProduct =
      await findSourceProduct(productId);

    if (!sourceProduct) {
      return jsonError("Product not found.", 404);
    }

    if (productIds.length > 0) {
      const selectedProducts =
        await prisma.product.findMany({
          where: {
            id: {
              in: productIds,
            },
            publishStatus: "published",
            isVisible: true,
          },
          select: {
            id: true,
          },
        });

      if (
        selectedProducts.length !== productIds.length
      ) {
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
          data: productIds.map(
            (targetProductId, index) => ({
              sourceProductId: productId,
              targetProductId,
              displayOrder: index,
            })
          ),
        });
      }
    });

    const alternatives =
      await prisma.productAlternative.findMany({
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

    return jsonSuccess({
      message:
        "Product alternatives updated successfully.",
      alternatives: alternatives.map((item) => ({
        id: item.id,
        displayOrder: item.displayOrder,
        product: item.targetProduct,
      })),
    });
  } catch (error) {
    console.error(
      "Admin alternatives update failed:",
      error
    );

    return jsonError(
      "Could not update product alternatives.",
      500
    );
  }
}
