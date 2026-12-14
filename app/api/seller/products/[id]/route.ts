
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
    select: { id: true, status: true, isActive: true },
  });

  if (!seller || seller.status !== "APPROVED" || !seller.isActive) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

async function findOwnProduct(id: string, sellerId: string) {
  return prisma.product.findFirst({
    where: { id, sellerId },
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      status: true,
      publishStatus: true,
      isVisible: true,
      shortDescription: true,
      description: true,
      categoryId: true,
      subcategoryId: true,
      websiteUrl: true,
      accessUrl: true,
      developerName: true,
      developerUrl: true,
      documentationUrl: true,
      supportUrl: true,
      pricingModel: true,
      licenseType: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true } },
      subcategory: { select: { id: true, name: true } },
    },
  });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) {
      return auth.error === "UNAUTHORIZED"
        ? json({ success: false, message: "Please sign in again." }, 401)
        : json({ success: false, message: "Your seller account is not active." }, 403);
    }

    const { id } = await context.params;

    if (!id || id.length > 100) {
      return json({ success: false, message: "Invalid product ID." }, 400);
    }

    const product = await findOwnProduct(id, auth.seller.id);

    if (!product) {
      return json({ success: false, message: "Product not found." }, 404);
    }

    return json({ success: true, product });
  } catch (error) {
    console.error("Seller product details failed:", error);
    return json({ success: false, message: "Could not load product details." }, 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth) {
      return auth.error === "UNAUTHORIZED"
        ? json({ success: false, message: "Please sign in again." }, 401)
        : json({ success: false, message: "Your seller account is not active." }, 403);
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
      where: { id, sellerId: auth.seller.id },
      select: {
        id: true,
        publishStatus: true,
        isVisible: true,
        status: true,
      },
    });

    if (!product) {
      return json({ success: false, message: "Product not found in your account." }, 404);
    }

    if (
      product.publishStatus !== "draft" ||
      product.isVisible ||
      product.status !== "draft"
    ) {
      return json({
        success: false,
        message: "This product can no longer be changed by the seller. Please contact Admin.",
      }, 403);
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

      return json({ success: true, message: "Product archived successfully." });
    }

    if (action !== "update") {
      return json({ success: false, message: "Invalid product action." }, 400);
    }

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
      return json({ success: false, message: "Enter a valid lowercase product slug." }, 400);
    }

    if (!PRODUCT_TYPES.includes(type as (typeof PRODUCT_TYPES)[number])) {
      return json({ success: false, message: "Invalid product type." }, 400);
    }

    for (const url of [
      websiteUrl,
      accessUrl,
      developerUrl,
      documentationUrl,
      supportUrl,
    ]) {
      if (!validUrl(url)) {
        return json({ success: false, message: "All links must be valid HTTP or HTTPS URLs." }, 400);
      }
    }

    if (type === "WEBSITE" && !websiteUrl) {
      return json({ success: false, message: "Website URL is required." }, 400);
    }

    if (
      ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
      !accessUrl
    ) {
      return json({ success: false, message: "Product Access URL is required." }, 400);
    }

    const duplicate = await prisma.product.findFirst({
      where: { slug, NOT: { id: product.id } },
      select: { id: true },
    });

    if (duplicate) {
      return json({ success: false, message: "This product slug is already in use." }, 409);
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
        return json({
          success: false,
          message: "Selected subcategory does not belong to the selected category.",
        }, 400);
      }
    }

    const updated = await prisma.product.update({
      where: { id: product.id },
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
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
        publishStatus: true,
        updatedAt: true,
      },
    });

    return json({
      success: true,
      message: "Product updated successfully.",
      product: updated,
    });
  } catch (error) {
    console.error("Seller product update failed:", error);
    return json({ success: false, message: "Could not update this product." }, 500);
  }
}
