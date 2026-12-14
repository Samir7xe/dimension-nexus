
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";
import { ProductType } from "@/app/generated/prisma/client";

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

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      googleId: true,
    },
  });

  if (
    !user ||
    !user.googleId ||
    user.googleId !== session.googleId ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      status: true,
      isActive: true,
      isVerified: true,
      autoPublishFashionProducts: true,
    },
  });

  if (!seller || seller.status !== "APPROVED" || !seller.isActive) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

function authError(error: "UNAUTHORIZED" | "NOT_APPROVED") {
  if (error === "UNAUTHORIZED") {
    return json(
      {
        success: false,
        message: "Please sign in with your seller account.",
      },
      401
    );
  }

  return json(
    {
      success: false,
      message:
        "Fashion seller access is available only to approved and active sellers.",
    },
    403
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if (auth.error) {
      return authError(auth.error);
    }

    const fashionCategory = await prisma.category.findFirst({
      where: {
        slug: "fashion",
        isVisible: true,
      },
      select: { id: true },
    });

    if (!fashionCategory) {
      return json({
        success: true,
        products: [],
        message: "Fashion category is not currently available.",
      });
    }

    const products = await prisma.product.findMany({
      where: {
        sellerId: auth.seller.id,
        categoryId: fashionCategory.id,
        type: ProductType.FASHION,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        fashionAffiliateUrl: true,
        fashionAvailability: true,
        status: true,
        publishStatus: true,
        isVisible: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Fashion seller products list failed:", error);

    return json(
      {
        success: false,
        message: "Could not load your Fashion products.",
      },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApprovedSeller();

    if (auth.error) {
      return authError(auth.error);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json(
        {
          success: false,
          message: "Invalid JSON request.",
        },
        400
      );
    }

    if (!isObject(body)) {
      return json(
        {
          success: false,
          message: "Invalid Fashion product data.",
        },
        400
      );
    }

    const data = body;

    // Seller API accepts Fashion products only.
    if (
      data.type !== undefined &&
      data.type !== "FASHION"
    ) {
      return json(
        {
          success: false,
          message:
            "Seller accounts can submit Fashion products only.",
        },
        400
      );
    }

    const name = clean(data.name, 120);
    const slug = clean(data.slug, 140).toLowerCase();
    const affiliateUrl = clean(data.affiliateUrl, 2000);
    const shortDescription = clean(data.shortDescription, 2000);

    const availability = clean(data.availability, 40);

    if (name.length < 2) {
      return json(
        {
          success: false,
          message: "Product name must contain at least 2 characters.",
        },
        400
      );
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return json(
        {
          success: false,
          message:
            "Enter a valid URL slug using lowercase letters, numbers and hyphens.",
        },
        400
      );
    }

    if (!affiliateUrl || !isHttpUrl(affiliateUrl)) {
      return json(
        {
          success: false,
          message: "Enter a valid HTTP or HTTPS Affiliate URL.",
        },
        400
      );
    }

    const allowedAvailability = [
      "AVAILABLE",
      "OUT_OF_STOCK",
      "PRE_ORDER",
    ];

    if (
      availability &&
      !allowedAvailability.includes(availability)
    ) {
      return json(
        {
          success: false,
          message: "Invalid Fashion product availability.",
        },
        400
      );
    }

    const category = await prisma.category.findFirst({
      where: {
        slug: "fashion",
        isVisible: true,
      },
      select: { id: true },
    });

    if (!category) {
      return json(
        {
          success: false,
          message: "Fashion Marketplace is not available right now.",
        },
        503
      );
    }

    const duplicate = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (duplicate) {
      return json(
        {
          success: false,
          message:
            "This product URL slug is already in use. Choose another slug.",
        },
        409
      );
    }

    // Auto-publishing is controlled only by Admin settings.
    const autoPublish =
      auth.seller.isVerified &&
      auth.seller.autoPublishFashionProducts;

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        type: ProductType.FASHION,

        categoryId: category.id,

        shortDescription: shortDescription || null,

        fashionAffiliateUrl: affiliateUrl,
        fashionAvailability: availability || null,

        sellerId: auth.seller.id,

        status: autoPublish ? "published" : "PENDING",
        publishStatus: autoPublish ? "published" : "draft",

        isVisible: autoPublish,
        isFeatured: false,
        isVerified: false,

        displayOrder: 0,
        priority: 0,

        publishedAt: autoPublish ? new Date() : null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        fashionAffiliateUrl: true,
        fashionAvailability: true,
        status: true,
        publishStatus: true,
        isVisible: true,
        createdAt: true,
      },
    });

    return json(
      {
        success: true,
        message: autoPublish
          ? "Fashion product submitted and published under Admin-authorized auto-publish permission."
          : "Fashion product submitted successfully. It is pending Admin approval.",
        product,
      },
      201
    );
  } catch (error) {
    console.error("Fashion seller product submission failed:", error);

    return json(
      {
        success: false,
        message:
          "Could not submit your Fashion product. Please try again.",
      },
      500
    );
  }
}
