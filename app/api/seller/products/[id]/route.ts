
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function clean(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validUrl(value: string): boolean {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) return { error: "UNAUTHORIZED" as const };

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      googleId: true,
      facebookId: true,
    },
  });

  if (!user || user.email.toLowerCase() !== session.email.toLowerCase()) {
    return { error: "UNAUTHORIZED" as const };
  }

  const linkedProviderId =
    session.provider === "facebook" ? user.facebookId : user.googleId;

  if (!linkedProviderId || linkedProviderId !== session.providerId) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      status: true,
      isActive: true,
    },
  });

  if (!seller || seller.status !== "APPROVED" || !seller.isActive) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

function authError(error: "UNAUTHORIZED" | "NOT_APPROVED") {
  return error === "UNAUTHORIZED"
    ? json(
        { success: false, message: "Please sign in again with your linked seller account." },
        401
      )
    : json(
        { success: false, message: "Your seller account is not active." },
        403
      );
}

async function findOwnProduct(id: string, sellerId: string) {
  return prisma.product.findFirst({
    where: {
      id,
      sellerId,
      type: "FASHION",
    },
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      status: true,
      publishStatus: true,
      isVisible: true,
      isVerified: true,
      shortDescription: true,
      description: true,
      categoryId: true,
      subcategoryId: true,
      fashionAffiliateUrl: true,
      fashionAvailability: true,
      fashionSeason: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true },
      },
      subcategory: {
        select: { id: true, name: true },
      },
      mediaItems: {
        orderBy: { displayOrder: "asc" },
        select: {
          id: true,
          displayOrder: true,
          media: {
            select: {
              id: true,
              fileUrl: true,
              altText: true,
              mimeType: true,
            },
          },
        },
      },
    },
  });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
    }

    const { id } = await context.params;

    if (!id || id.length > 100) {
      return json({ success: false, message: "Invalid product ID." }, 400);
    }

    const product = await findOwnProduct(id, auth.seller.id);

    if (!product) {
      return json({ success: false, message: "Fashion product not found." }, 404);
    }

    return json({ success: true, product });
  } catch (error) {
    console.error("Seller Fashion product details failed:", error);

    return json(
      { success: false, message: "Could not load Fashion product details." },
      500
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
    }

    const { id } = await context.params;

    if (!id || id.length > 100) {
      return json({ success: false, message: "Invalid product ID." }, 400);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json({ success: false, message: "Invalid JSON request." }, 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ success: false, message: "Invalid request data." }, 400);
    }

    const data = body as Record<string, unknown>;
    const action = clean(data.action, 20).toLowerCase();

    const product = await prisma.product.findFirst({
      where: {
        id,
        sellerId: auth.seller.id,
        type: "FASHION",
      },
      select: {
        id: true,
        status: true,
        publishStatus: true,
        isVisible: true,
      },
    });

    if (!product) {
      return json(
        { success: false, message: "Fashion product not found in your account." },
        404
      );
    }

    if (
      product.publishStatus !== "draft" ||
      product.isVisible ||
      product.status !== "draft"
    ) {
      return json(
        {
          success: false,
          message: "This product is now managed by Admin and can no longer be changed by the seller.",
        },
        403
      );
    }

    if (action === "archive") {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          status: "archived",
          publishStatus: "archived",
          isVisible: false,
          isFeatured: false,
        },
      });

      return json({
        success: true,
        message: "Fashion product archived successfully.",
      });
    }

    if (action !== "update") {
      return json(
        { success: false, message: "Invalid product action." },
        400
      );
    }

    const name = clean(data.name, 120);
    const slug = clean(data.slug, 140).toLowerCase();
    const description = clean(data.description, 20000);
    const shortDescription = clean(data.shortDescription, 2000);
    const categoryId = clean(data.categoryId, 100);
    const subcategoryId = clean(data.subcategoryId, 100);
    const fashionAffiliateUrl = clean(data.fashionAffiliateUrl, 2000);
    const fashionAvailability = clean(data.fashionAvailability, 80);
    const fashionSeason = clean(data.fashionSeason, 80);

    if (name.length < 2) {
      return json(
        { success: false, message: "Product name must contain at least 2 characters." },
        400
      );
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return json(
        { success: false, message: "Enter a valid lowercase product URL slug." },
        400
      );
    }

    if (!description) {
      return json(
        { success: false, message: "Fashion product description is required." },
        400
      );
    }

    if (!validUrl(fashionAffiliateUrl)) {
      return json(
        { success: false, message: "Enter a valid HTTP or HTTPS affiliate URL." },
        400
      );
    }

    const duplicate = await prisma.product.findFirst({
      where: {
        slug,
        NOT: { id: product.id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return json(
        { success: false, message: "This product URL slug is already in use." },
        409
      );
    }

    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true, isVisible: true },
      });

      if (!category || !category.isVisible) {
        return json(
          { success: false, message: "Selected category is unavailable." },
          400
        );
      }
    }

    if (subcategoryId) {
      const subcategory = await prisma.subcategory.findUnique({
        where: { id: subcategoryId },
        select: {
          id: true,
          categoryId: true,
          isVisible: true,
        },
      });

      if (
        !subcategory ||
        !subcategory.isVisible ||
        !categoryId ||
        subcategory.categoryId !== categoryId
      ) {
        return json(
          {
            success: false,
            message: "Selected subcategory does not belong to the selected category.",
          },
          400
        );
      }
    }

    const updated = await prisma.product.update({
      where: { id: product.id },
      data: {
        name,
        slug,
        description,
        shortDescription: shortDescription || null,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
        fashionAffiliateUrl: fashionAffiliateUrl || null,
        fashionAvailability: fashionAvailability || null,
        fashionSeason: fashionSeason || null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
        publishStatus: true,
        fashionAffiliateUrl: true,
        fashionAvailability: true,
        fashionSeason: true,
        updatedAt: true,
      },
    });

    return json({
      success: true,
      message: "Fashion product updated successfully.",
      product: updated,
    });
  } catch (error) {
    console.error("Seller Fashion product update failed:", error);

    return json(
      { success: false, message: "Could not update this Fashion product." },
      500
    );
  }
}
