
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PRODUCTS = 10;

function json(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function text(value: unknown, maxLength = 200) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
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
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > MAX_PRODUCTS
  ) {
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

  return new Set(ids).size === ids.length ? ids : null;
}

async function requireAdmin() {
  return (await getAdminSession()) !== null;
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

/**
 * Use the same Fashion category rule as the public Fashion API.
 * Only published and visible products belonging to visible
 * Fashion-scope categories can be selected.
 */
const publishedFashionFilter = {
  publishStatus: "published" as const,
  isVisible: true,
  category: {
    is: {
      scope: "FASHION" as const,
      isVisible: true,
    },
  },
};

async function validateProducts(productIds: string[]) {
  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      ...publishedFashionFilter,
    },
    select: {
      id: true,
    },
  });

  if (products.length !== productIds.length) {
    return (
      "শুধু Published এবং দৃশ্যমান Fashion Product নির্বাচন করা যাবে।"
    );
  }

  return null;
}

async function validateImage(imageMediaId: string) {
  const image = await prisma.mediaAsset.findFirst({
    where: {
      id: imageMediaId,
      mediaType: "IMAGE",
      folder: "product-media",
      storageKey: {
        not: null,
      },
    },
    select: {
      id: true,
    },
  });

  return image !== null;
}

const getupInclude = {
  image: {
    select: {
      id: true,
      name: true,
      fileName: true,
      fileUrl: true,
      altText: true,
      mimeType: true,
    },
  },
  products: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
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
                  altText: true,
                },
              },
            },
            orderBy: {
              displayOrder: "asc" as const,
            },
            take: 3,
          },
        },
      },
    },
    orderBy: [
      { displayOrder: "asc" as const },
      { createdAt: "asc" as const },
    ],
  },
};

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
    const [getups, fashionProducts, mediaImages] =
      await Promise.all([
        prisma.fashionGetup.findMany({
          include: getupInclude,
          orderBy: [
            { displayOrder: "asc" },
            { createdAt: "desc" },
          ],
        }),

        prisma.product.findMany({
          where: publishedFashionFilter,
          select: {
            id: true,
            name: true,
            slug: true,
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
                    altText: true,
                  },
                },
              },
              orderBy: {
                displayOrder: "asc",
              },
              take: 3,
            },
          },
          orderBy: [
            { displayOrder: "asc" },
            { createdAt: "desc" },
          ],
          take: 500,
        }),

        prisma.mediaAsset.findMany({
          where: {
            mediaType: "IMAGE",
            folder: "product-media",
            storageKey: {
              not: null,
            },
          },
          select: {
            id: true,
            name: true,
            fileName: true,
            fileUrl: true,
            altText: true,
            mimeType: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 500,
        }),
      ]);

    return json({
      success: true,
      getups,
      fashionProducts,
      mediaImages,
    });
  } catch (error) {
    console.error("Admin Fashion Getups GET failed:", error);

    return json(
      {
        success: false,
        message: "Fashion Getups লোড করা যায়নি।",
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
        message: "Invalid JSON or Getup data.",
      },
      400
    );
  }

  const imageMediaId = text(body.imageMediaId, 100);
  const productIds = parseProductIds(body.productIds);
  const displayOrder = body.displayOrder ?? 0;
  const isActive =
    body.isActive === undefined ? true : body.isActive;

  if (!imageMediaId) {
    return json(
      {
        success: false,
        message: "Getup-এর Image নির্বাচন করুন।",
      },
      400
    );
  }

  if (!productIds) {
    return json(
      {
        success: false,
        message:
          "একটি Getup-এ ১ থেকে ১০টি আলাদা Published Fashion Product নির্বাচন করুন।",
      },
      400
    );
  }

  if (!validOrder(displayOrder)) {
    return json(
      {
        success: false,
        message: "Invalid Getup display order.",
      },
      400
    );
  }

  if (typeof isActive !== "boolean") {
    return json(
      {
        success: false,
        message: "Invalid Getup active status.",
      },
      400
    );
  }

  try {
    if (!(await validateImage(imageMediaId))) {
      return json(
        {
          success: false,
          message: "নির্বাচিত Image Media Library-তে পাওয়া যায়নি।",
        },
        400
      );
    }

    const productError = await validateProducts(productIds);

    if (productError) {
      return json(
        {
          success: false,
          message: productError,
        },
        400
      );
    }

    const getup = await prisma.fashionGetup.create({
      data: {
        imageMediaId,
        displayOrder,
        isActive,
        products: {
          create: productIds.map((productId, index) => ({
            productId,
            displayOrder: index,
          })),
        },
      },
      include: getupInclude,
    });

    return json(
      {
        success: true,
        message: "Fashion Getup তৈরি হয়েছে।",
        getup,
      },
      201
    );
  } catch (error) {
    console.error("Fashion Getup creation failed:", error);

    return json(
      {
        success: false,
        message: "Fashion Getup তৈরি করা যায়নি।",
      },
      500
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
  const action = text(body.action, 40);

  if (!id) {
    return json(
      {
        success: false,
        message: "Getup ID প্রয়োজন।",
      },
      400
    );
  }

  try {
    const existing = await prisma.fashionGetup.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return json(
        {
          success: false,
          message: "Fashion Getup পাওয়া যায়নি।",
        },
        404
      );
    }

    if (action === "toggle-active") {
      if (typeof body.isActive !== "boolean") {
        return json(
          {
            success: false,
            message: "Valid active status প্রয়োজন।",
          },
          400
        );
      }

      const getup = await prisma.fashionGetup.update({
        where: { id },
        data: {
          isActive: body.isActive,
        },
      });

      return json({
        success: true,
        message: body.isActive
          ? "Getup সক্রিয় করা হয়েছে।"
          : "Getup নিষ্ক্রিয় করা হয়েছে।",
        getup,
      });
    }

    if (action === "update") {
      const imageMediaId =
        body.imageMediaId === undefined
          ? null
          : text(body.imageMediaId, 100);

      const productIds =
        body.productIds === undefined
          ? null
          : parseProductIds(body.productIds);

      const displayOrder =
        body.displayOrder === undefined
          ? undefined
          : body.displayOrder;

      const isActive =
        body.isActive === undefined
          ? undefined
          : body.isActive;

      if (body.imageMediaId !== undefined && !imageMediaId) {
        return json(
          {
            success: false,
            message: "সঠিক Image নির্বাচন করুন।",
          },
          400
        );
      }

      if (
        body.productIds !== undefined &&
        !productIds
      ) {
        return json(
          {
            success: false,
            message:
              "একটি Getup-এ ১ থেকে ১০টি আলাদা Published Fashion Product নির্বাচন করুন।",
          },
          400
        );
      }

      if (
        displayOrder !== undefined &&
        !validOrder(displayOrder)
      ) {
        return json(
          {
            success: false,
            message: "Invalid display order.",
          },
          400
        );
      }

      if (
        isActive !== undefined &&
        typeof isActive !== "boolean"
      ) {
        return json(
          {
            success: false,
            message: "Invalid active status.",
          },
          400
        );
      }

      if (
        imageMediaId &&
        !(await validateImage(imageMediaId))
      ) {
        return json(
          {
            success: false,
            message: "নির্বাচিত Image পাওয়া যায়নি।",
          },
          400
        );
      }

      if (productIds) {
        const productError = await validateProducts(productIds);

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

      const getup = await prisma.$transaction(async (tx) => {
        await tx.fashionGetup.update({
          where: { id },
          data: {
            ...(imageMediaId ? { imageMediaId } : {}),
            ...(displayOrder !== undefined
              ? { displayOrder }
              : {}),
            ...(isActive !== undefined ? { isActive } : {}),
          },
        });

        if (productIds) {
          await tx.fashionGetupProduct.deleteMany({
            where: { getupId: id },
          });

          await tx.fashionGetupProduct.createMany({
            data: productIds.map((productId, index) => ({
              getupId: id,
              productId,
              displayOrder: index,
            })),
          });
        }

        return tx.fashionGetup.findUnique({
          where: { id },
          include: getupInclude,
        });
      });

      return json({
        success: true,
        message: "Fashion Getup আপডেট হয়েছে।",
        getup,
      });
    }

    return json(
      {
        success: false,
        message: "Unsupported Getup action.",
      },
      400
    );
  } catch (error) {
    console.error("Fashion Getup PATCH failed:", error);

    return json(
      {
        success: false,
        message: "Fashion Getup আপডেট করা যায়নি।",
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
        message: "Getup ID প্রয়োজন।",
      },
      400
    );
  }

  try {
    const result = await prisma.fashionGetup.deleteMany({
      where: { id },
    });

    if (result.count === 0) {
      return json(
        {
          success: false,
          message: "Fashion Getup পাওয়া যায়নি।",
        },
        404
      );
    }

    return json({
      success: true,
      message: "Fashion Getup মুছে ফেলা হয়েছে।",
    });
  } catch (error) {
    console.error("Fashion Getup DELETE failed:", error);

    return json(
      {
        success: false,
        message: "Fashion Getup মুছে ফেলা যায়নি।",
      },
      500
    );
  }
}
