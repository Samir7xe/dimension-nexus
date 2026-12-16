
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";
import {
  Prisma,
  ProductType,
} from "@/app/generated/prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_GALLERY_IMAGES = 30;
const MAX_PRICE = 9999999999.99;

type JsonRecord = Record<string, unknown>;

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function clean(value: unknown, max = 2000): string {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function isObject(value: unknown): value is JsonRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function parsePrice(value: unknown): Prisma.Decimal | null {
  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return null;
  }

  const raw =
    typeof value === "number" || typeof value === "string"
      ? String(value).trim()
      : "";

  if (
    !raw ||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(raw)
  ) {
    throw new Error(
      "Enter a valid price with up to 2 decimal places."
    );
  }

  const number = Number(raw);

  if (
    !Number.isFinite(number) ||
    number < 0 ||
    number > MAX_PRICE
  ) {
    throw new Error("The entered price is outside the allowed range.");
  }

  return new Prisma.Decimal(raw);
}

function getDiscountPercent(
  sellingPrice: Prisma.Decimal | number | string | null,
  originalPrice: Prisma.Decimal | number | string | null
): number | null {
  if (sellingPrice === null || originalPrice === null) {
    return null;
  }

  const selling = Number(sellingPrice);
  const original = Number(originalPrice);

  if (
    !Number.isFinite(selling) ||
    !Number.isFinite(original) ||
    original <= selling ||
    original <= 0
  ) {
    return null;
  }

  return Math.round(
    ((original - selling) / original) * 100
  );
}

function formatProductPricing<
  T extends {
    sellingPrice: Prisma.Decimal | null;
    originalPrice: Prisma.Decimal | null;
    currency: string;
  }
>(product: T) {
  return {
    ...product,
    sellingPrice: product.sellingPrice?.toString() ?? null,
    originalPrice: product.originalPrice?.toString() ?? null,
    currency: product.currency,
    discountPercent: getDiscountPercent(
      product.sellingPrice,
      product.originalPrice
    ),
  };
}

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      id: true,
      email: true,
      googleId: true,
      facebookId: true,
    },
  });

  if (
    !user ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const linkedProviderId =
    session.provider === "google"
      ? user.googleId
      : session.provider === "facebook"
        ? user.facebookId
        : null;

  if (
    !linkedProviderId ||
    linkedProviderId !== session.providerId
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: {
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
      isActive: true,
      autoPublishFashionProducts: true,
    },
  });

  if (
    !seller ||
    seller.status !== "APPROVED" ||
    !seller.isActive
  ) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

function authError(
  error: "UNAUTHORIZED" | "NOT_APPROVED"
) {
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

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
    }

    const fashionCategory = await prisma.category.findFirst({
      where: {
        slug: "fashion",
        isVisible: true,
      },
      select: {
        id: true,
      },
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
        description: true,
        shortDescription: true,
        fashionAffiliateUrl: true,
        fashionAvailability: true,
        fashionSeason: true,

        sellingPrice: true,
        originalPrice: true,
        currency: true,

        status: true,
        publishStatus: true,
        isVisible: true,
        createdAt: true,
        updatedAt: true,
        publishedAt: true,

        logo: {
          select: {
            id: true,
            fileName: true,
            fileUrl: true,
            altText: true,
          },
        },

        subcategory: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        fashionCollectionItems: {
          select: {
            collection: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },

        fashionColorImages: {
          orderBy: [
            { displayOrder: "asc" },
            { createdAt: "asc" },
          ],
          select: {
            id: true,
            colorName: true,
            displayOrder: true,
            media: {
              select: {
                id: true,
                fileName: true,
                fileUrl: true,
                altText: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return json({
      success: true,
      products: products.map(formatProductPricing),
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

    if ("error" in auth && auth.error) {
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
    const description = clean(data.description, 10000);
    const shortDescription = clean(data.shortDescription, 500);
    const affiliateUrl = clean(data.affiliateUrl, 2000);
    const mainImageId = clean(data.mainImageId, 100);
    const collectionId = clean(data.collectionId, 100);
    const subcategoryId = clean(data.subcategoryId, 100);
    const availability = clean(data.availability, 40);
    const season = clean(data.season, 40);

    let sellingPrice: Prisma.Decimal | null;
    let originalPrice: Prisma.Decimal | null;

    try {
      sellingPrice = parsePrice(data.sellingPrice);
      originalPrice = parsePrice(data.originalPrice);
    } catch (error) {
      return json(
        {
          success: false,
          message:
            error instanceof Error
              ? error.message
              : "Invalid product price.",
        },
        400
      );
    }

    const currencyInput =
      data.currency === undefined ||
      data.currency === null ||
      data.currency === ""
        ? "INR"
        : clean(data.currency, 3).toUpperCase();

    if (!/^[A-Z]{3}$/.test(currencyInput)) {
      return json(
        {
          success: false,
          message:
            "Currency must be a valid 3-letter uppercase currency code.",
        },
        400
      );
    }

    if (
      originalPrice !== null &&
      sellingPrice === null
    ) {
      return json(
        {
          success: false,
          message:
            "Selling Price is required when Original Price is entered.",
        },
        400
      );
    }

    if (
      sellingPrice !== null &&
      originalPrice !== null &&
      originalPrice.lessThanOrEqualTo(sellingPrice)
    ) {
      return json(
        {
          success: false,
          message:
            "Original Price must be greater than Selling Price.",
        },
        400
      );
    }

    if (name.length < 2) {
      return json(
        {
          success: false,
          message:
            "Product name must contain at least 2 characters.",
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
          message:
            "Enter a valid HTTP or HTTPS Affiliate URL.",
        },
        400
      );
    }

    if (!mainImageId) {
      return json(
        {
          success: false,
          message: "A Main Product Image is required.",
        },
        400
      );
    }

    if (!collectionId || !subcategoryId) {
      return json(
        {
          success: false,
          message:
            "Select an active Fashion Collection and Category.",
        },
        400
      );
    }

    const allowedAvailability = [
      "AVAILABLE",
      "OUT_OF_STOCK",
      "PRE_ORDER",
    ];

    if (!allowedAvailability.includes(availability)) {
      return json(
        {
          success: false,
          message:
            "Select a valid product availability.",
        },
        400
      );
    }

    const allowedSeasons = [
      "",
      "ALL_SEASON",
      "SPRING",
      "SUMMER",
      "AUTUMN",
      "WINTER",
      "MONSOON",
    ];

    if (!allowedSeasons.includes(season)) {
      return json(
        {
          success: false,
          message: "Select a valid Fashion season.",
        },
        400
      );
    }

    const rawGallery = Array.isArray(data.galleryImages)
      ? data.galleryImages
      : [];

    if (rawGallery.length > MAX_GALLERY_IMAGES) {
      return json(
        {
          success: false,
          message: `You can add up to ${MAX_GALLERY_IMAGES} additional images.`,
        },
        400
      );
    }

    const galleryImages: {
      mediaId: string;
      colorName: string;
      displayOrder: number;
    }[] = [];

    for (
      let index = 0;
      index < rawGallery.length;
      index++
    ) {
      const item = rawGallery[index];

      if (!isObject(item)) {
        return json(
          {
            success: false,
            message: "Invalid Fashion gallery image data.",
          },
          400
        );
      }

      const mediaId = clean(item.mediaId, 100);
      const colorName =
        clean(item.colorName, 80) || "Gallery image";

      if (!mediaId) {
        return json(
          {
            success: false,
            message:
              "Every gallery image must have a valid Media ID.",
          },
          400
        );
      }

      galleryImages.push({
        mediaId,
        colorName,
        displayOrder: index,
      });
    }

    const allMediaIds = [
      mainImageId,
      ...galleryImages.map((item) => item.mediaId),
    ];

    if (
      new Set(allMediaIds).size !== allMediaIds.length
    ) {
      return json(
        {
          success: false,
          message:
            "The same image cannot be selected more than once.",
        },
        400
      );
    }

    const fashionCategory = await prisma.category.findFirst({
      where: {
        slug: "fashion",
        isVisible: true,
      },
      select: {
        id: true,
      },
    });

    if (!fashionCategory) {
      return json(
        {
          success: false,
          message:
            "Fashion Marketplace is not available right now.",
        },
        503
      );
    }

    const subcategory = await prisma.subcategory.findFirst({
      where: {
        id: subcategoryId,
        categoryId: fashionCategory.id,
        isVisible: true,
      },
      select: {
        id: true,
      },
    });

    if (!subcategory) {
      return json(
        {
          success: false,
          message:
            "The selected Fashion Category is not active or valid.",
        },
        400
      );
    }

    const collection = await prisma.fashionCollection.findFirst({
      where: {
        id: collectionId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!collection) {
      return json(
        {
          success: false,
          message:
            "The selected Fashion Collection is not active or valid.",
        },
        400
      );
    }

    const mediaItems = await prisma.mediaAsset.findMany({
      where: {
        id: {
          in: allMediaIds,
        },
        folder: `seller:${auth.seller.id}`,
        mediaType: "IMAGE",
        storageKey: {
          not: null,
        },
      },
      select: {
        id: true,
      },
    });

    if (mediaItems.length !== allMediaIds.length) {
      return json(
        {
          success: false,
          message:
            "One or more images are invalid or do not belong to your Seller account.",
        },
        403
      );
    }

    const duplicate = await prisma.product.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
      },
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

    const autoPublish =
      auth.seller.autoPublishFashionProducts;

    const product = await prisma.$transaction(
      async (tx) => {
        return tx.product.create({
          data: {
            name,
            slug,
            description: description || null,
            shortDescription: shortDescription || null,

            type: ProductType.FASHION,
            categoryId: fashionCategory.id,
            subcategoryId: subcategory.id,
            logoMediaId: mainImageId,

            fashionAffiliateUrl: affiliateUrl,
            fashionAvailability: availability,
            fashionSeason: season || null,

            sellingPrice,
            originalPrice,
            currency: currencyInput,

            sellerId: auth.seller.id,

            status: autoPublish ? "published" : "draft",
            publishStatus: autoPublish ? "published" : "draft",
            isVisible: autoPublish,
            isFeatured: false,
            isVerified: false,
            displayOrder: 0,
            priority: 0,
            publishedAt: autoPublish ? new Date() : null,

            fashionCollectionItems: {
              create: {
                collectionId: collection.id,
                displayOrder: 0,
              },
            },

            fashionColorImages: {
              create: galleryImages.map((image) => ({
                mediaId: image.mediaId,
                colorName: image.colorName,
                displayOrder: image.displayOrder,
              })),
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,

            sellingPrice: true,
            originalPrice: true,
            currency: true,

            fashionAvailability: true,
            fashionSeason: true,
            status: true,
            publishStatus: true,
            isVisible: true,
            createdAt: true,
            publishedAt: true,
          },
        });
      }
    );

    return json(
      {
        success: true,
        message: autoPublish
          ? "Fashion product published successfully."
          : "Fashion product submitted successfully. It will remain hidden until it is approved by Admin.",
        product: formatProductPricing(product),
      },
      201
    );
  } catch (error) {
    console.error(
      "Fashion seller product submission failed:",
      error
    );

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
