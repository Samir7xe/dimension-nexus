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

function normalizeTags(value: unknown):
  | { success: true; tags: string[] }
  | { success: false; message: string } {
  if (!Array.isArray(value)) {
    return {
      success: false,
      message: "Tags অবশ্যই একটি Array হতে হবে।",
    };
  }

  if (value.length > 20) {
    return {
      success: false,
      message: "একটি Product-এর জন্য সর্বোচ্চ ২০টি Tag রাখা যাবে।",
    };
  }

  if (!value.every((item) => typeof item === "string")) {
    return {
      success: false,
      message: "প্রতিটি Tag অবশ্যই Text হতে হবে।",
    };
  }

  const tags = value.map((item) => item.trim());

  if (tags.some((tag) => tag.length === 0 || tag.length > 40)) {
    return {
      success: false,
      message: "প্রতিটি Tag ১ থেকে ৪০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const uniqueTags = [
    ...new Map(
      tags.map((tag) => [tag.toLowerCase(), tag])
    ).values(),
  ];

  return {
    success: true,
    tags: uniqueTags,
  };
}

function createTagSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function findProduct(productId: string) {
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
 * Returns all tags assigned to a product.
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
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const links = await prisma.productTagLink.findMany({
      where: {
        productId,
      },
      include: {
        tag: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return NextResponse.json(
      {
        success: true,
        product,
        tags: links.map((link) => link.tag),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Product tags loading failed:", error);

    return jsonError(
      "Could not load product tags.",
      500
    );
  }
}

/**
 * PUT
 * Replaces all tags assigned to a product.
 *
 * JSON:
 * {
 *   "tags": ["Productivity", "Android", "Free"]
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
    return jsonError("Invalid tag data.");
  }

  const data = body as Record<string, unknown>;
  const parsed = normalizeTags(data.tags);

  if (!parsed.success) {
    return jsonError(parsed.message);
  }

  const tags = parsed.tags;

  const preparedTags = tags.map((name) => ({
    name,
    slug: createTagSlug(name),
  }));

  if (preparedTags.some((tag) => !tag.slug)) {
    return jsonError(
      "Tag-এ অন্তত একটি English letter অথবা number থাকতে হবে।"
    );
  }

  if (
    new Set(preparedTags.map((tag) => tag.slug)).size !==
    preparedTags.length
  ) {
    return jsonError(
      "একাধিক Tag একই URL Slug তৈরি করছে। আলাদা নাম ব্যবহার করুন।"
    );
  }

  try {
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const savedTags = await prisma.$transaction(async (tx) => {
      await tx.productTagLink.deleteMany({
        where: {
          productId,
        },
      });

      const result = [];

      for (const tag of preparedTags) {
        const savedTag = await tx.productTag.upsert({
          where: {
            slug: tag.slug,
          },
          create: {
            name: tag.name,
            slug: tag.slug,
          },
          update: {},
          select: {
            id: true,
            name: true,
            slug: true,
          },
        });

        await tx.productTagLink.create({
          data: {
            productId,
            tagId: savedTag.id,
          },
        });

        result.push(savedTag);
      }

      return result;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product tags updated successfully.",
        tags: savedTags,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Product tags update failed:", error);

    return jsonError(
      "Could not update product tags. Please check the tag data.",
      500
    );
  }
}

/**
 * DELETE
 * Removes all tags assigned to this product.
 * Shared tags used by other products remain untouched.
 */
export async function DELETE(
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
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const result = await prisma.productTagLink.deleteMany({
      where: {
        productId,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product tags removed successfully.",
        removedCount: result.count,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Product tags removal failed:", error);

    return jsonError(
      "Could not remove product tags.",
      500
    );
  }
  }
    
