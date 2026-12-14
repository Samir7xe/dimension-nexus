import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ColorImageInput = {
  mediaId: string;
  colorName: string;
  displayOrder: number;
};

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

async function requireAdmin() {
  const session = await getAdminSession();
  return session !== null;
}

async function findFashionProduct(id: string) {
  return prisma.product.findFirst({
    where: {
      id,
      category: {
        is: {
          slug: "fashion",
        },
      },
    },
    select: {
      id: true,
      name: true,
    },
  });
}

function parseColorImages(
  value: unknown
):
  | { success: true; items: ColorImageInput[] }
  | { success: false; message: string } {
  if (!Array.isArray(value) || value.length > 30) {
    return {
      success: false,
      message: "সর্বোচ্চ ৩০টি Color Image রাখা যাবে।",
    };
  }

  const items: ColorImageInput[] = [];

  for (let index = 0; index < value.length; index++) {
    const item = value[index];

    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      return {
        success: false,
        message: "Color Image data সঠিক নয়।",
      };
    }

    const record = item as Record<string, unknown>;
    const mediaId =
      typeof record.mediaId === "string"
        ? record.mediaId.trim()
        : "";
    const colorName =
      typeof record.colorName === "string"
        ? record.colorName.trim()
        : "";
    const displayOrder =
      record.displayOrder === undefined
        ? index
        : record.displayOrder;

    if (
      !mediaId ||
      mediaId.length > 100 ||
      !colorName ||
      colorName.length > 80
    ) {
      return {
        success: false,
        message: "প্রতিটি Image-এর Media ID ও Color Name দিতে হবে।",
      };
    }

    if (
      typeof displayOrder !== "number" ||
      !Number.isInteger(displayOrder) ||
      displayOrder < 0 ||
      displayOrder > 100000
    ) {
      return {
        success: false,
        message: "Color Image-এর Display Order সঠিক নয়।",
      };
    }

    items.push({
      mediaId,
      colorName,
      displayOrder,
    });
  }

  const uniqueIds = new Set(items.map((item) => item.mediaId));

  if (uniqueIds.size !== items.length) {
    return {
      success: false,
      message: "একই Image একাধিকবার নির্বাচন করা যাবে না।",
    };
  }

  return {
    success: true,
    items,
  };
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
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
    const { id } = await context.params;
    const product = await findFashionProduct(id);

    if (!product) {
      return json(
        {
          success: false,
          message: "Fashion product পাওয়া যায়নি।",
        },
        404
      );
    }

    const colorImages =
      await prisma.fashionProductColorImage.findMany({
        where: {
          productId: product.id,
        },
        include: {
          media: {
            select: {
              id: true,
              name: true,
              fileName: true,
              fileUrl: true,
              storageKey: true,
              folder: true,
              mediaType: true,
              mimeType: true,
              altText: true,
            },
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      });

    return json({
      success: true,
      product,
      colorImages,
    });
  } catch (error) {
    console.error("Fashion color images GET failed:", error);

    return json(
      {
        success: false,
        message: "Color Gallery load করা যায়নি।",
      },
      500
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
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
    const { id } = await context.params;
    const product = await findFashionProduct(id);

    if (!product) {
      return json(
        {
          success: false,
          message: "Fashion product পাওয়া যায়নি।",
        },
        404
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json(
        {
          success: false,
          message: "Invalid JSON data.",
        },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return json(
        {
          success: false,
          message: "Invalid Color Gallery data.",
        },
        400
      );
    }

    const parsed = parseColorImages(
      (body as Record<string, unknown>).colorImages
    );

    if (!parsed.success) {
      return json(
        {
          success: false,
          message: parsed.message,
        },
        400
      );
    }

    const mediaIds = parsed.items.map(
      (item) => item.mediaId
    );

    if (mediaIds.length > 0) {
      const mediaAssets = await prisma.mediaAsset.findMany({
        where: {
          id: {
            in: mediaIds,
          },
          mediaType: "IMAGE",
        },
        select: {
          id: true,
        },
      });

      if (mediaAssets.length !== mediaIds.length) {
        return json(
          {
            success: false,
            message:
              "এক বা একাধিক Image পাওয়া যায়নি অথবা সেটি Image Format নয়।",
          },
          400
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.fashionProductColorImage.deleteMany({
        where: {
          productId: product.id,
        },
      });

      if (parsed.items.length > 0) {
        await tx.fashionProductColorImage.createMany({
          data: parsed.items.map((item) => ({
            productId: product.id,
            mediaId: item.mediaId,
            colorName: item.colorName,
            displayOrder: item.displayOrder,
          })),
        });
      }
    });

    const colorImages =
      await prisma.fashionProductColorImage.findMany({
        where: {
          productId: product.id,
        },
        include: {
          media: {
            select: {
              id: true,
              name: true,
              fileName: true,
              fileUrl: true,
              storageKey: true,
              folder: true,
              mediaType: true,
              mimeType: true,
              altText: true,
            },
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      });

    return json({
      success: true,
      message: "Fashion Color Gallery আপডেট হয়েছে।",
      colorImages,
    });
  } catch (error) {
    console.error("Fashion color images PUT failed:", error);

    return json(
      {
        success: false,
        message: "Color Gallery সংরক্ষণ করা যায়নি।",
      },
      500
    );
  }
        }
  
