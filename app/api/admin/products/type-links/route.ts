
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const PRODUCT_TYPES = [
  "ANDROID_APK",
  "PLAY_STORE_APP",
  "WEBSITE",
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
] as const;

type ProductType = (typeof PRODUCT_TYPES)[number];

function jsonResponse(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
    },
  });
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return true;

  try {
    const url = new URL(value);

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return jsonResponse(
      {
        success: false,
        message: "Unauthorized",
      },
      401
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      {
        success: false,
        message: "Invalid JSON body.",
      },
      400
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonResponse(
      {
        success: false,
        message: "Invalid product data.",
      },
      400
    );
  }

  const value = body as Record<string, unknown>;

  const id = cleanText(value.id, 100);
  const typeValue = cleanText(value.type, 40);

  const websiteUrl = cleanText(value.websiteUrl, 2000);
  const accessUrl = cleanText(value.accessUrl, 2000);

  if (!id) {
    return jsonResponse(
      {
        success: false,
        message: "Product ID is required.",
      },
      400
    );
  }

  if (
    typeof value.id !== "string" ||
    value.id.trim().length > 100
  ) {
    return jsonResponse(
      {
        success: false,
        message: "Invalid product ID.",
      },
      400
    );
  }

  if (
    !PRODUCT_TYPES.includes(typeValue as ProductType)
  ) {
    return jsonResponse(
      {
        success: false,
        message: "Invalid product type.",
      },
      400
    );
  }

  const type = typeValue as ProductType;

  if (
    (typeof value.websiteUrl === "string" &&
      value.websiteUrl.trim().length > 2000) ||
    (typeof value.accessUrl === "string" &&
      value.accessUrl.trim().length > 2000)
  ) {
    return jsonResponse(
      {
        success: false,
        message: "URL exceeds the allowed length.",
      },
      400
    );
  }

  if (
    !isValidHttpUrl(websiteUrl) ||
    !isValidHttpUrl(accessUrl)
  ) {
    return jsonResponse(
      {
        success: false,
        message: "সঠিক HTTP অথবা HTTPS URL দিন।",
      },
      400
    );
  }

  if (type !== "WEBSITE" && websiteUrl) {
    return jsonResponse(
      {
        success: false,
        message: "Website URL এই Product Type-এর জন্য প্রযোজ্য নয়।",
      },
      400
    );
  }

  if (
    !["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
    accessUrl
  ) {
    return jsonResponse(
      {
        success: false,
        message: "Access URL এই Product Type-এর জন্য প্রযোজ্য নয়।",
      },
      400
    );
  }

  const data = {
    websiteUrl: type === "WEBSITE" ? websiteUrl || null : null,

    accessUrl: [
      "WEB_APP",
      "ONLINE_TOOL",
      "DIGITAL_PRODUCT",
    ].includes(type)
      ? accessUrl || null
      : null,
  };

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        type: true,
      },
    });

    if (!product) {
      return jsonResponse(
        {
          success: false,
          message: "Product not found.",
        },
        404
      );
    }

    if (product.type !== type) {
      return jsonResponse(
        {
          success: false,
          message:
            "Product type does not match the saved product.",
        },
        409
      );
    }

    await prisma.product.update({
      where: { id },
      data,
    });

    return jsonResponse({
      success: true,
      message: "Product URL configuration saved.",
    });
  } catch (error) {
    console.error("Product type URL save failed:", error);

    return jsonResponse(
      {
        success: false,
        message:
          "Product URL configuration could not be saved.",
      },
      500
    );
  }
}
