
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";
import { ProductType } from "@/app/generated/prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonRecord = Record<string, unknown>;

const ALLOWED_TYPES = [
  ProductType.ANDROID_APK,
  ProductType.PLAY_STORE_APP,
  ProductType.WEBSITE,
  ProductType.WEB_APP,
  ProductType.ONLINE_TOOL,
  ProductType.DIGITAL_PRODUCT,
] as const;

type SellerProductType = (typeof ALLOWED_TYPES)[number];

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

function isAllowedType(value: string): value is SellerProductType {
  return ALLOWED_TYPES.includes(value as SellerProductType);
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
        message: "Please sign in with your linked seller account.",
      },
      401
    );
  }

  return json(
    {
      success: false,
      message: "Only approved and active sellers can manage products.",
    },
    403
  );
}

async function validateCategory(categoryId: string, subcategoryId: string) {
  if (categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, slug: true, isVisible: true },
    });

    if (!category || !category.isVisible || category.slug === "fashion") {
      return "Selected category is unavailable for general products.";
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
      return "Selected subcategory does not belong to the selected category.";
    }
  }

  return null;
}

function getProductInput(body: JsonRecord) {
  return {
    name: clean(body.name, 120),
    slug: clean(body.slug, 140).toLowerCase(),

    // Runtime validation is performed by validateProductInput.
    typeValue: clean(body.type, 60) as SellerProductType,

    categoryId: clean(body.categoryId, 100),
    subcategoryId: clean(body.subcategoryId, 100),
    description: clean(body.description, 20000),
    shortDescription: clean(body.shortDescription, 2000),
    websiteUrl: clean(body.websiteUrl, 2000),
    accessUrl: clean(body.accessUrl, 2000),
    developerName: clean(body.developerName, 160),
    developerUrl: clean(body.developerUrl, 2000),
    documentationUrl: clean(body.documentationUrl, 2000),
    supportUrl: clean(body.supportUrl, 2000),
    pricingModel: clean(body.pricingModel, 80),
    licenseType: clean(body.licenseType, 120),
  };
}

function validateProductInput(input: ReturnType<typeof getProductInput>) {
  if (input.name.length < 2) {
    return "Product name must contain at least 2 characters.";
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    return "Enter a valid lowercase product URL slug.";
  }

  if (!isAllowedType(input.typeValue)) {
    return "Select a valid product type.";
  }

  if (!input.description) {
    return "Product description is required.";
  }

  const urls = [
    input.websiteUrl,
    input.accessUrl,
    input.developerUrl,
    input.documentationUrl,
    input.supportUrl,
  ];

  if (urls.some((url) => !validUrl(url))) {
    return "One or more URLs are invalid. Use HTTP or HTTPS links.";
  }

  return null;
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
    }

    const products = await prisma.product.findMany({
      where: {
        sellerId: auth.seller.id,
        type: { not: ProductType.FASHION },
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
        createdAt: true,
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

    return json(
      {
        success: false,
        message: "Could not load your products.",
      },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json(
        { success: false, message: "Invalid JSON request." },
        400
      );
    }

    if (!isObject(body)) {
      return json(
        { success: false, message: "Invalid product data." },
        400
      );
    }

    const input = getProductInput(body);
    const validationError = validateProductInput(input);

    if (validationError) {
      return json({ success: false, message: validationError }, 400);
    }

    const categoryError = await validateCategory(
      input.categoryId,
      input.subcategoryId
    );

    if (categoryError) {
      return json({ success: false, message: categoryError }, 400);
    }

    const duplicate = await prisma.product.findUnique({
      where: { slug: input.slug },
      select: { id: true },
    });

    if (duplicate) {
      return json(
        {
          success: false,
          message: "This product URL slug is already in use.",
        },
        409
      );
    }

    const product = await prisma.product.create({
      data: {
        name: input.name,
        slug: input.slug,
        type: input.typeValue,
        description: input.description,
        shortDescription: input.shortDescription || null,

        categoryId: input.categoryId || null,
        subcategoryId: input.subcategoryId || null,

        websiteUrl: input.websiteUrl || null,
        accessUrl: input.accessUrl || null,
        developerName: input.developerName || null,
        developerUrl: input.developerUrl || null,
        documentationUrl: input.documentationUrl || null,
        supportUrl: input.supportUrl || null,
        pricingModel: input.pricingModel || null,
        licenseType: input.licenseType || null,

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

    return json(
      {
        success: true,
        message:
          "Product submitted successfully. It is saved as a draft and requires Admin review before publishing.",
        product,
      },
      201
    );
  } catch (error) {
    console.error("Seller product submission failed:", error);

    return json(
      {
        success: false,
        message: "Could not submit your product. Please try again.",
      },
      500
    );
  }
}
