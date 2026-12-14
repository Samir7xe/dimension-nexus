import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";
import { ProductType } from "@/app/generated/prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCT_TYPES = [
  "ANDROID_APK",
  "PLAY_STORE_APP",
  "WEBSITE",
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
] as const;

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
    select: { id: true, email: true, googleId: true },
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
    },
  });

  if (!seller || seller.status !== "APPROVED" || !seller.isActive) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) {
      return auth.error === "UNAUTHORIZED"
        ? json({ success: false, message: "Please sign in with your Google account." }, 401)
        : json({ success: false, message: "Product management is available only to approved and active sellers." }, 403);
    }

    const products = await prisma.product.findMany({
      where: { sellerId: auth.seller.id },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
        publishStatus: true,
        isVisible: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: { id: true, name: true },
        },
        subcategory: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return json({ success: true, products });
  } catch (error) {
    console.error("Seller products list failed:", error);
    return json({ success: false, message: "Could not load your products." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) {
      return auth.error === "UNAUTHORIZED"
        ? json({ success: false, message: "Please sign in with your Google account." }, 401)
        : json({ success: false, message: "Only approved and active sellers can submit products." }, 403);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json({ success: false, message: "Invalid JSON request." }, 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ success: false, message: "Invalid product data." }, 400);
    }

    const data = body as Record<string, unknown>;

    const name = clean(data.name, 120);
    const slug = clean(data.slug, 140).toLowerCase();
    const type = clean(data.type, 40).toUpperCase();
    const description = clean(data.description, 20000);
    const shortDescription = clean(data.shortDescription, 2000);
    const categoryId = clean(data.categoryId, 100);
    const subcategoryId = clean(data.subcategoryId, 100);
    const websiteUrl = clean(data.websiteUrl, 2000);
    const accessUrl = clean(data.accessUrl, 2000);
    const developerName = clean(data.developerName, 150);
    const developerUrl = clean(data.developerUrl, 2000);
    const documentationUrl = clean(data.documentationUrl, 2000);
    const supportUrl = clean(data.supportUrl, 2000);
    const pricingModel = clean(data.pricingModel, 80);
    const licenseType = clean(data.licenseType, 100);

    if (name.length < 2) {
      return json({ success: false, message: "Product name must contain at least 2 characters." }, 400);
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return json({ success: false, message: "Enter a valid URL slug using lowercase letters, numbers and hyphens." }, 400);
    }

    if (!PRODUCT_TYPES.includes(type as (typeof PRODUCT_TYPES)[number])) {
      return json({ success: false, message: "Invalid product type." }, 400);
    }

    if (description.length > 20000 || shortDescription.length > 2000) {
      return json({ success: false, message: "Product description is too long." }, 400);
    }

    for (const url of [
      websiteUrl,
      accessUrl,
      developerUrl,
      documentationUrl,
      supportUrl,
    ]) {
      if (!validUrl(url)) {
        return json({ success: false, message: "All product links must be valid HTTP or HTTPS URLs." }, 400);
      }
    }

    if (type === "WEBSITE" && !websiteUrl) {
      return json({ success: false, message: "Website URL is required for Website products." }, 400);
    }

    if (
      ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
      !accessUrl
    ) {
      return json({ success: false, message: "Product Access URL is required." }, 400);
    }

    const duplicate = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (duplicate) {
      return json({ success: false, message: "This product URL slug is already in use. Choose another slug." }, 409);
    }

    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true, isVisible: true },
      });

      if (!category || !category.isVisible) {
        return json({ success: false, message: "Selected category is unavailable." }, 400);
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
        return json({ success: false, message: "Selected subcategory does not belong to the selected category." }, 400);
      }
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        type: type as ProductType,
        description: description || null,
        shortDescription: shortDescription || null,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
        websiteUrl: websiteUrl || null,
        accessUrl: accessUrl || null,
        developerName: developerName || null,
        developerUrl: developerUrl || null,
        documentationUrl: documentationUrl || null,
        supportUrl: supportUrl || null,
        pricingModel: pricingModel || null,
        licenseType: licenseType || null,

        // Server-controlled moderation defaults.
        sellerId: auth.seller.id,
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
        createdAt: true,
      },
    });

    return json({
      success: true,
      message: "Product submitted successfully. It is saved as a draft and requires Admin review before publishing.",
      product,
    }, 201);
  } catch (error) {
    console.error("Seller product submission failed:", error);
    return json({ success: false, message: "Could not submit your product. Please try again." }, 500);
  }
      }
