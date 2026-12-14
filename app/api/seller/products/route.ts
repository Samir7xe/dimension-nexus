
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonRecord = Record<string, unknown>;

function json(data: JsonRecord, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function clean(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isObject(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

  if (!session) {
    return { error: "UNAUTHORIZED" as const };
  }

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
      { success: false, message: "Please sign in with your linked seller account." },
      401
    );
  }

  return json(
    { success: false, message: "Only approved and active sellers can manage Fashion products." },
    403
  );
}

async function validateCategory(categoryId: string, subcategoryId: string) {
  if (categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, isVisible: true },
    });

    if (!category || !category.isVisible) {
      return "Selected category is unavailable.";
    }
  }

  if (subcategoryId) {
    const subcategory = await prisma.subcategory.findUnique({
      where: { id: subcategoryId },
      select: { id: true, categoryId: true, isVisible: true },
    });

    if (
      !subcategory ||
      !subcategory.isVisible ||
      !categoryId ||
      subcategory.categoryId !== categoryId
    ) {
      return "Selected subcategory does not belong to the selected category.";
    }
  }

  return null;
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) return authError(auth.error);

    const products = await prisma.product.findMany({
      where: {
        sellerId: auth.seller.id,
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
      orderBy: { createdAt: "desc" },
    });

    return json({ success: true, products });
  } catch (error) {
    console.error("Seller Fashion products list failed:", error);
    return json(
      { success: false, message: "Could not load your Fashion products." },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) return authError(auth.error);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json({ success: false, message: "Invalid JSON request." }, 400);
    }

    if (!isObject(body)) {
      return json({ success: false, message: "Invalid product data." }, 400);
    }

    const name = clean(body.name, 120);
    const slug = clean(body.slug, 140).toLowerCase();
    const description = clean(body.description, 20000);
    const shortDescription = clean(body.shortDescription, 2000);
    const categoryId = clean(body.categoryId, 100);
    const subcategoryId = clean(body.subcategoryId, 100);
    const fashionAffiliateUrl = clean(body.fashionAffiliateUrl, 2000);
    const fashionAvailability = clean(body.fashionAvailability, 80);
    const fashionSeason = clean(body.fashionSeason, 80);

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

    const categoryError = await validateCategory(categoryId, subcategoryId);

    if (categoryError) {
      return json({ success: false, message: categoryError }, 400);
    }

    const duplicate = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (duplicate) {
      return json(
        { success: false, message: "This product URL slug is already in use." },
        409
      );
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        type: "FASHION",
        description,
        shortDescription: shortDescription || null,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
        fashionAffiliateUrl: fashionAffiliateUrl || null,
        fashionAvailability: fashionAvailability || null,
        fashionSeason: fashionSeason || null,

        sellerId: auth.seller.id,

        // Seller submissions remain hidden until Admin moderation.
        status: "draft",
        publishStatus: "draft",
        isVisible: false,
        isFeatured: false,
        isVerified: false,
        displayOrder: 0,
        priority: 0,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
        publishStatus: true,
        isVisible: true,
        fashionAffiliateUrl: true,
        fashionAvailability: true,
        fashionSeason: true,
        createdAt: true,
      },
    });

    return json(
      {
        success: true,
        message: "Fashion product submitted successfully. It is saved as a draft and requires Admin review before publishing.",
        product,
      },
      201
    );
  } catch (error) {
    console.error("Seller Fashion product submission failed:", error);

    return json(
      { success: false, message: "Could not submit your Fashion product. Please try again." },
      500
    );
  }
}
