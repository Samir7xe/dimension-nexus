
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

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

const PUBLISH_STATUSES = [
  "draft",
  "published",
  "archived",
] as const;

const DOWNLOAD_MODES = [
  "APK",
  "PLAY_STORE",
  "COMING_SOON",
] as const;

type ProductType = (typeof PRODUCT_TYPES)[number];
type PublishStatus = (typeof PUBLISH_STATUSES)[number];
type DownloadMode = (typeof DOWNLOAD_MODES)[number];

function isValidString(value: unknown, maxLength: number) {
  return (
    typeof value === "string" &&
    value.trim().length <= maxLength
  );
}

function optionalText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

async function isAdmin() {
  const session = await getAdminSession();
  return session !== null;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          subcategory: {
            select: { id: true, name: true, slug: true },
          },
          downloadConfig: true,
          mediaItems: {
            include: {
              media: true,
            },
            orderBy: {
              displayOrder: "asc",
            },
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "desc" },
        ],
        take: 200,
      }),

      prisma.category.findMany({
        where: { isVisible: true },
        include: {
          subcategories: {
            where: { isVisible: true },
            orderBy: { displayOrder: "asc" },
          },
        },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      categories,
    });
  } catch (error) {
    console.error("Admin product list failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load products and categories.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, message: "Invalid product data." },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;

  const name = optionalText(data.name);
  const slug = optionalText(data.slug).toLowerCase();
  const description = optionalText(data.description);
  const shortDescription = optionalText(data.shortDescription);

  const typeValue = optionalText(data.type) || "DIGITAL_PRODUCT";
  const publishValue = optionalText(data.publishStatus) || "draft";

  const categoryId = optionalText(data.categoryId);
  const subcategoryId = optionalText(data.subcategoryId);

  const seoTitle = optionalText(data.seoTitle);
  const seoDescription = optionalText(data.seoDescription);
  const seoKeywords = optionalText(data.seoKeywords);
  const canonicalUrl = optionalText(data.canonicalUrl);

  const displayOrder = Number(data.displayOrder ?? 0);
  const priority = Number(data.priority ?? 0);

  const isFeatured = data.isFeatured === true;
  const isVisible = data.isVisible !== false;

  if (!name || name.length > 120) {
    return NextResponse.json(
      {
        success: false,
        message: "Product name is required and must be within 120 characters.",
      },
      { status: 400 }
    );
  }

  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    slug.length > 140
  ) {
    return NextResponse.json(
      { success: false, message: "Enter a valid unique URL slug." },
      { status: 400 }
    );
  }

  if (
    !isValidString(description, 20000) ||
    !isValidString(shortDescription, 2000)
  ) {
    return NextResponse.json(
      { success: false, message: "Product description is too long." },
      { status: 400 }
    );
  }

  if (!PRODUCT_TYPES.includes(typeValue as ProductType)) {
    return NextResponse.json(
      { success: false, message: "Invalid product type." },
      { status: 400 }
    );
  }

  if (!PUBLISH_STATUSES.includes(publishValue as PublishStatus)) {
    return NextResponse.json(
      { success: false, message: "Invalid publishing status." },
      { status: 400 }
    );
  }

  if (
    !Number.isInteger(displayOrder) ||
    displayOrder < 0 ||
    displayOrder > 100000 ||
    !Number.isInteger(priority) ||
    priority < 0 ||
    priority > 100000
  ) {
    return NextResponse.json(
      { success: false, message: "Invalid display order or priority." },
      { status: 400 }
    );
  }

  if (
    !isValidString(seoTitle, 70) ||
    !isValidString(seoDescription, 320) ||
    !isValidString(seoKeywords, 500) ||
    !isValidString(canonicalUrl, 500)
  ) {
    return NextResponse.json(
      { success: false, message: "SEO information exceeds its character limit." },
      { status: 400 }
    );
  }

  if (canonicalUrl) {
    try {
      const url = new URL(canonicalUrl);

      if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
      ) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid canonical URL." },
        { status: 400 }
      );
    }
  }

  const downloadModeValue = optionalText(data.downloadMode);
  const apkUrl = optionalText(data.apkUrl);
  const playStoreUrl = optionalText(data.playStoreUrl);
  const comingSoonMessage = optionalText(data.comingSoonMessage);

  if (
    downloadModeValue &&
    !DOWNLOAD_MODES.includes(downloadModeValue as DownloadMode)
  ) {
    return NextResponse.json(
      { success: false, message: "Invalid download configuration." },
      { status: 400 }
    );
  }

  if (
    !isValidString(apkUrl, 2000) ||
    !isValidString(playStoreUrl, 2000) ||
    !isValidString(comingSoonMessage, 500)
  ) {
    return NextResponse.json(
      { success: false, message: "Download information is too long." },
      { status: 400 }
    );
  }

  for (const value of [apkUrl, playStoreUrl]) {
    if (!value) continue;

    try {
      const url = new URL(value);

      if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
      ) {
        throw new Error("Invalid URL protocol");
      }
    } catch {
      return NextResponse.json(
        { success: false, message: "Download links must be valid HTTP or HTTPS URLs." },
        { status: 400 }
      );
    }
  }

  try {
    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });

      if (!category) {
        return NextResponse.json(
          { success: false, message: "Selected category was not found." },
          { status: 400 }
        );
      }
    }

    if (subcategoryId) {
      const subcategory = await prisma.subcategory.findUnique({
        where: { id: subcategoryId },
        select: { id: true, categoryId: true },
      });

      if (
        !subcategory ||
        !categoryId ||
        subcategory.categoryId !== categoryId
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Selected subcategory does not belong to this category.",
          },
          { status: 400 }
        );
      }
    }

    const publishStatus = publishValue as PublishStatus;
    const downloadMode = downloadModeValue as DownloadMode | "";

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description: description || null,
        shortDescription: shortDescription || null,
        type: typeValue as ProductType,
        status: publishStatus,
        publishStatus,
        isFeatured,
        isVisible,
        displayOrder,
        priority,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        seoKeywords: seoKeywords || null,
        canonicalUrl: canonicalUrl || null,
        publishedAt:
          publishStatus === "published" ? new Date() : null,

        ...(downloadMode
          ? {
              downloadConfig: {
                create: {
                  mode: downloadMode,
                  apkUrl: apkUrl || null,
                  playStoreUrl: playStoreUrl || null,
                  comingSoonMessage: comingSoonMessage || null,
                  isEnabled: true,
                },
              },
            }
          : {}),
      },
      include: {
        category: true,
        subcategory: true,
        downloadConfig: true,
        mediaItems: {
          include: { media: true },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin product creation failed:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Could not create product. The slug may already exist or the submitted data may be invalid.",
      },
      { status: 409 }
    );
  }
}
