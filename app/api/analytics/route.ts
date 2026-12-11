
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
  "PAGE_VIEW",
  "PRODUCT_VIEW",
  "SEARCH",
  "PRODUCT_COMPARE",
  "WISHLIST_ADD",
  "WISHLIST_REMOVE",
  "REVIEW_SUBMITTED",
  "PRODUCT_REPORT",
  "DOWNLOAD_PAGE_VIEW",
]);

const ALLOWED_DEVICE_TYPES = new Set([
  "MOBILE",
  "TABLET",
  "DESKTOP",
  "UNKNOWN",
]);

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  const cleaned = value.trim();

  if (!cleaned || cleaned.length > maxLength) return null;

  return cleaned;
}

function validPath(value: string | null) {
  if (!value) return null;

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return null;
  }

  return value;
}

function cleanMetadata(
  value: unknown
): Prisma.InputJsonObject | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  try {
    const serialized = JSON.stringify(value);

    if (!serialized || serialized.length > 2000) {
      return null;
    }

    const parsed: unknown = JSON.parse(serialized);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return null;
    }

    return parsed as Prisma.InputJsonObject;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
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
      { success: false, message: "Invalid analytics event." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;

  const eventName = cleanText(record.eventName, 50)?.toUpperCase();
  const path = validPath(cleanText(record.path, 500));

  const visitorId = cleanText(record.visitorId, 100);
  const sessionId = cleanText(record.sessionId, 100);

  const requestedDevice = cleanText(record.deviceType, 20)?.toUpperCase();

  const deviceType =
    requestedDevice && ALLOWED_DEVICE_TYPES.has(requestedDevice)
      ? requestedDevice
      : "UNKNOWN";

  const metadata = cleanMetadata(record.metadata);

  if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
    return NextResponse.json(
      { success: false, message: "Unsupported analytics event." },
      { status: 400 }
    );
  }

  if (!path) {
    return NextResponse.json(
      { success: false, message: "A valid page path is required." },
      { status: 400 }
    );
  }

  if (
    record.metadata !== undefined &&
    record.metadata !== null &&
    !metadata
  ) {
    return NextResponse.json(
      { success: false, message: "Invalid or oversized event metadata." },
      { status: 400 }
    );
  }

  try {
    await prisma.analyticsEvent.create({
      data: {
        eventName,
        path,
        visitorId,
        sessionId,
        deviceType,
        metadata: metadata ?? undefined,
      },
    });

    return NextResponse.json(
      { success: true, message: "Analytics event recorded." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Analytics event recording failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not record analytics event.",
      },
      { status: 500 }
    );
  }
}
