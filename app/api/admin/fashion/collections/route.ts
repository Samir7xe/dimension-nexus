
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_COLLECTION_NAME = 100;
const MAX_DESCRIPTION = 2000;
const MAX_PRODUCTS = 100;

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function text(value: unknown, maxLength = 2000): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function validSlug(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 120 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function validOrder(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100000
  );
}

function parseProductIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_PRODUCTS) {
    return null;
  }

  if (
    !value.every(
      (item) =>
        typeof item === "string" &&
        item.trim().length > 0 &&
        item.trim().length <= 100
    )
  ) {
    return null;
  }

  const ids = value.map((item) => item.trim());

  if (new Set(ids).size !== ids.length) {
    return null;
  }

  return ids;
}

function getDiscountPercent(
  sellingPrice: unknown,
  originalPrice: unknown
): number | null {
  if (sellingPrice == null || originalPrice == null) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    selling < 0 ||
    original <= selling ||
    original <= 0
  ) {
    return null;
  }

  return Math.round(((original - selling) / original) * 100);
}

async function requireAdmin() {
  const session = await getAdminSession();
  return session !== null;
}

const PUBLIC_SELLER_FILTER = {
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

const FASHION_PRODUCT_FILTER = {
  publishStatus: "published" as const,
  isVisible: true,
  category: {
    is: {
      slug: "fashion",
      isVisible: true,
    },
  },
  ...PUBLIC_SELLER_FILTER,
};

async function validateFashionProducts(productIds: string[]) {
  if (productIds.length === 0) {
    return null;
  }

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      ...FASHION_PRODUCT_FILTER,
    },
    select: {
      id: true,
    },
  });

  if (products.length !== productIds.length) {
    return (
      "One or more products are unavailable, unpublished, " +
      "or do not belong to the Fashion category."
    );
  }

  return null;
}

function parseCollectionInput(body: Record<string, unknown>) {
  const name = text(body.name, MAX_COLLECTION_NAME);
  const slug = text(body.slug, 120).toLowerCase();
  const description = text(body.description, MAX_DESCRIPTION);
  const displayOrder = body.displayOrder ?? 0;
  const isActive =
    body.isActive === undefined ? true : body.isActive;

  if (!name) {
    return { error: "Collection name is required." };
  }

  if (!validSlug(slug)) {
    return { error: "Enter a valid collection slug." };
  }

  if (!validOrder(displayOrder)) {
    return { error: "Invalid collection display order." };
  }

  if (typeof isActive !== "boolean") {
    return { error: "Invalid collection active status." };
  }

  let productIds: string[] | undefined;

  if (body.productIds !== undefined) {
    const parsed = parseProductIds(body.productIds);

    if (!parsed) {
      return {
        error:
          "Invalid product selection. Duplicate IDs are not allowed and the maximum is 100.",
      };
    }

    productIds = parsed;
  }

  return {
    data: {
      name,
      slug,
      description,
      displayOrder,
      isActive,
      productIds,
    },
  };
}

async function readJsonBody(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function getCollectionWithProducts(id: string) {
  return prisma.fashionCollection.findUnique({
    where: { id },
    include: {
      products: {
        include: {
          product: {
            include: {
              logo: true,
              mediaItems: {
                include: {
                  media: true,
                },
                orderBy: {
                  displayOrder: "asc",
                },
              },
              seller: {
                select: {
                  id: true,
                  businessName: true,
                  status: true,
                  isActive: true,
                },
              },
            },
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      },
    },
  });
}

export async function GET() {
  if (!(await requireAdmin())) {
    return json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      401
    );
  }

  try {
    const [collections, fashionProducts] = await Promise.all([
      prisma.fashionCollection.findMany({
        include: {
          products: {
            include: {
              product: {
                include: {
                  logo: true,
                  mediaItems: {
                    include: {
                      media: true,
                    },
                    orderBy: {
                      displayOrder: "asc",
                    },
                  },
                  seller: {
                    select: {
                      id: true,
                      businessName: true,
                      status: true,
                      isActive: true,
                    },
                  },
                },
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

      prisma.product.findMany({
        where: FASHION_PRODUCT_FILTER,
        select: {
          id: true,
          name: true,
          slug: true,
          websiteUrl: true,
          accessUrl: true,

          // Current product pricing
          sellingPrice: true,
          originalPrice: true,
          currency: true,

          logo: {
            select: {
              fileUrl: true,
              altText: true,
            },
          },
          mediaItems: {
            include: {
              media: {
                select: {
                  fileUrl: true,
                  mediaType: true,
                  altText: true,
                },
              },
            },
            orderBy: {
              displayOrder: "asc",
            },
            take: 5,
          },
          seller: {
            select: {
              businessName: true,
              status: true,
              isActive: true,
            },
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "desc" },
        ],
        take: 200,
      }),
    ]);

    const productsWithDiscount = fashionProducts.map((product) => ({
      ...product,
      discountPercent: getDiscountPercent(
        product.sellingPrice,
        product.originalPrice
      ),
    }));

    return json({
      success: true,
      collections,
      fashionProducts: productsWithDiscount,
    });
  } catch (error) {
    console.error("Admin fashion collections GET failed:", error);

    return json(
      {
        success: false,
        message: "Could not load Fashion collections.",
      },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      401
    );
  }

  const body = await readJsonBody(request);

  if (!body) {
    return json(
      {
        success: false,
        message: "Invalid JSON or collection data.",
      },
      400
    );
  }

  const parsed = parseCollectionInput(body);

  if ("error" in parsed) {
    return json(
      {
        success: false,
        message: parsed.error,
      },
      400
    );
  }

  const data = parsed.data;

  try {
    const productIds = data.productIds ?? [];
    const productError = await validateFashionProducts(productIds);

    if (productError) {
      return json(
        {
          success: false,
          message: productError,
        },
        400
      );
    }

    const collection = await prisma.fashionCollection.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        displayOrder: data.displayOrder,
        isActive: data.isActive,
        products: {
          create: productIds.map((productId, index) => ({
            productId,
            displayOrder: index,
          })),
        },
      },
      include: {
        products: {
          include: {
            product: {
              include: {
                logo: true,
                mediaItems: {
                  include: {
                    media: true,
                  },
                  orderBy: {
                    displayOrder: "asc",
                  },
                },
              },
            },
          },
          orderBy: {
            displayOrder: "asc",
          },
        },
      },
    });

    return json(
      {
        success: true,
        message: "Fashion collection created successfully.",
        collection,
      },
      201
    );
  } catch (error) {
    console.error("Fashion collection creation failed:", error);

    return json(
      {
        success: false,
        message:
          "Could not create collection. The slug may already exist.",
      },
      409
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdmin())) {
    return json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      401
    );
  }

  const record = await readJsonBody(request);

  if (!record) {
    return json(
      {
        success: false,
        message: "Invalid JSON or request data.",
      },
      400
    );
  }

  const action = text(record.action, 40);

  try {
    // Reorder all collections.
    if (action === "reorder-collections") {
      const collectionIds = parseProductIds(record.collectionIds);

      if (!collectionIds) {
        return json(
          {
            success: false,
            message: "Invalid collection order.",
          },
          400
        );
      }

      const existing = await prisma.fashionCollection.findMany({
        where: {
          id: { in: collectionIds },
        },
        select: { id: true },
      });

      if (existing.length !== collectionIds.length) {
        return json(
          {
            success: false,
            message: "One or more collections were not found.",
          },
          404
        );
      }

      await prisma.$transaction(
        collectionIds.map((id, index) =>
          prisma.fashionCollection.update({
            where: { id },
            data: { displayOrder: index },
          })
        )
      );

      return json({
        success: true,
        message: "Collection order updated successfully.",
      });
    }

    const id = text(record.id, 100);

    if (!id) {
      return json(
        {
          success: false,
          message: "Collection ID is required.",
        },
        400
      );
    }

    const existing = await prisma.fashionCollection.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return json(
        {
          success: false,
          message: "Collection not found.",
        },
        404
      );
    }

    // Activate or deactivate a collection.
    if (action === "toggle-active") {
      if (typeof record.isActive !== "boolean") {
        return json(
          {
            success: false,
            message: "A valid active status is required.",
          },
          400
        );
      }

      const collection = await prisma.fashionCollection.update({
        where: { id },
        data: {
          isActive: record.isActive,
        },
      });

      return json({
        success: true,
        message: record.isActive
          ? "Collection activated."
          : "Collection deactivated.",
        collection,
      });
    }

    // Reorder products already assigned to a collection.
    if (action === "reorder-products") {
      const productIds = parseProductIds(record.productIds);

      if (!productIds) {
        return json(
          {
            success: false,
            message: "Invalid product order.",
          },
          400
        );
      }

      const currentItems =
        await prisma.fashionCollectionProduct.findMany({
          where: { collectionId: id },
          select: { productId: true },
        });

      const currentIds = new Set(
        currentItems.map((item) => item.productId)
      );

      if (
        productIds.length !== currentIds.size ||
        productIds.some((productId) => !currentIds.has(productId))
      ) {
        return json(
          {
            success: false,
            message:
              "Product order must contain every assigned product exactly once.",
          },
          400
        );
      }

      await prisma.$transaction(
        productIds.map((productId, index) =>
          prisma.fashionCollectionProduct.update({
            where: {
              collectionId_productId: {
                collectionId: id,
                productId,
              },
            },
            data: {
              displayOrder: index,
            },
          })
        )
      );

      return json({
        success: true,
        message: "Collection product order updated.",
      });
    }

    // Assign or remove products without requiring collection fields.
    if (action === "assign-products") {
      const productIds = parseProductIds(record.productIds);

      if (!productIds) {
        return json(
          {
            success: false,
            message:
              "Invalid product selection. Duplicate IDs are not allowed and the maximum is 100.",
          },
          400
        );
      }

      const productError = await validateFashionProducts(productIds);

      if (productError) {
        return json(
          {
            success: false,
            message: productError,
          },
          400
        );
      }

      const collection = await prisma.$transaction(async (tx) => {
        await tx.fashionCollectionProduct.deleteMany({
          where: { collectionId: id },
        });

        if (productIds.length > 0) {
          await tx.fashionCollectionProduct.createMany({
            data: productIds.map((productId, index) => ({
              collectionId: id,
              productId,
              displayOrder: index,
            })),
          });
        }

        return tx.fashionCollection.findUnique({
          where: { id },
          include: {
            products: {
              include: {
                product: {
                  include: {
                    logo: true,
                    mediaItems: {
                      include: {
                        media: true,
                      },
                      orderBy: {
                        displayOrder: "asc",
                      },
                    },
                    seller: {
                      select: {
                        id: true,
                        businessName: true,
                        status: true,
                        isActive: true,
                      },
                    },
                  },
                },
              },
              orderBy: [
                { displayOrder: "asc" },
                { createdAt: "asc" },
              ],
            },
          },
        });
      });

      return json({
        success: true,
        message: "Collection products updated successfully.",
        collection,
      });
    }

    // Update collection information and optionally its product list.
    if (action === "update") {
      const parsed = parseCollectionInput(record);

      if ("error" in parsed) {
        return json(
          {
            success: false,
            message: parsed.error,
          },
          400
        );
      }

      const data = parsed.data;
      const productIds = data.productIds;

      if (productIds !== undefined) {
        const productError = await validateFashionProducts(productIds);

        if (productError) {
          return json(
            {
              success: false,
              message: productError,
            },
            400
          );
        }
      }

      const collection = await prisma.$transaction(async (tx) => {
        await tx.fashionCollection.update({
          where: { id },
          data: {
            name: data.name,
            slug: data.slug,
            description: data.description || null,
            displayOrder: data.displayOrder,
            isActive: data.isActive,
          },
        });

        if (productIds !== undefined) {
          await tx.fashionCollectionProduct.deleteMany({
            where: { collectionId: id },
          });

          if (productIds.length > 0) {
            await tx.fashionCollectionProduct.createMany({
              data: productIds.map((productId, index) => ({
                collectionId: id,
                productId,
                displayOrder: index,
              })),
            });
          }
        }

        return getCollectionWithProducts(id);
      });

      return json({
        success: true,
        message: "Fashion collection updated successfully.",
        collection,
      });
    }

    return json(
      {
        success: false,
        message: "Unsupported collection action.",
      },
      400
    );
  } catch (error) {
    console.error("Fashion collection PATCH failed:", error);

    return json(
      {
        success: false,
        message:
          "Could not update the collection. Check the submitted data.",
      },
      500
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await requireAdmin())) {
    return json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      401
    );
  }

  const body = await readJsonBody(request);

  if (!body) {
    return json(
      {
        success: false,
        message: "Invalid JSON or request data.",
      },
      400
    );
  }

  const id = text(body.id, 100);

  if (!id) {
    return json(
      {
        success: false,
        message: "Collection ID is required.",
      },
      400
    );
  }

  try {
    const result = await prisma.fashionCollection.deleteMany({
      where: { id },
    });

    if (result.count === 0) {
      return json(
        {
          success: false,
          message: "Collection not found.",
        },
        404
      );
    }

    return json({
      success: true,
      message: "Fashion collection deleted successfully.",
    });
  } catch (error) {
    console.error("Fashion collection DELETE failed:", error);

    return json(
      {
        success: false,
        message: "Could not delete the collection.",
      },
      500
    );
  }
}
