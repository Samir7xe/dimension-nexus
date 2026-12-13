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

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function validHttpUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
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

  const value = body as Record<string, unknown>;
  const id = text(value.id);
  const type = text(value.type);

  const websiteUrl = text(value.websiteUrl);
  const accessUrl = text(value.accessUrl);

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Product ID is required." },
      { status: 400 }
    );
  }

  if (!PRODUCT_TYPES.includes(type as (typeof PRODUCT_TYPES)[number])) {
    return NextResponse.json(
      { success: false, message: "Invalid product type." },
      { status: 400 }
    );
  }

  if (
    websiteUrl.length > 2000 ||
    accessUrl.length > 2000 ||
    !validHttpUrl(websiteUrl) ||
    !validHttpUrl(accessUrl)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "সঠিক HTTP অথবা HTTPS URL দিন।",
      },
      { status: 400 }
    );
  }

  const data = {
    websiteUrl:
      type === "WEBSITE" && websiteUrl
        ? websiteUrl
        : null,

    accessUrl:
      ["WEB_APP", "ONLINE_TOOL", "DIGITAL_PRODUCT"].includes(type) &&
      accessUrl
        ? accessUrl
        : null,
  };

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true, type: true },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    if (product.type !== type) {
      return NextResponse.json(
        {
          success: false,
          message: "Product type does not match the saved product.",
        },
        { status: 409 }
      );
    }

    await prisma.product.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Product URL configuration saved.",
    });
  } catch (error) {
    console.error("Product type URL save failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Product URL configuration could not be saved.",
      },
      { status: 500 }
    );
  }
}
