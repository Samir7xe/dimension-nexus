
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const REPORT_REASONS = [
  "BROKEN_LINK",
  "INCORRECT_INFORMATION",
  "SECURITY_CONCERN",
  "COPYRIGHT",
  "INAPPROPRIATE_CONTENT",
  "OTHER",
] as const;

type ReportReason = (typeof REPORT_REASONS)[number];

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

function isValidEmail(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function isValidVisitorId(value: string): boolean {
  if (!value) return true;

  return (
    value.length >= 8 &&
    value.length <= 100 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (
    typeof slug !== "string" ||
    !slug.trim() ||
    slug.length > 140
  ) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonError("Invalid report data.", 400);
  }

  const record = body as Record<string, unknown>;

  const reasonValue = cleanText(record.reason, 50);

  const reason = REPORT_REASONS.includes(
    reasonValue as ReportReason
  )
    ? (reasonValue as ReportReason)
    : null;

  const visitorId = cleanText(record.visitorId, 100);
  const reporterName = cleanText(record.reporterName, 80);
  const reporterEmail = cleanText(
    record.reporterEmail,
    254
  ).toLowerCase();
  const message = cleanText(record.message, 2000);

  if (!reason) {
    return jsonError(
      "Please select a valid report reason.",
      400
    );
  }

  if (
    (typeof record.visitorId === "string" &&
      record.visitorId.trim().length > 100) ||
    (typeof record.reporterName === "string" &&
      record.reporterName.trim().length > 80) ||
    (typeof record.reporterEmail === "string" &&
      record.reporterEmail.trim().length > 254) ||
    (typeof record.message === "string" &&
      record.message.trim().length > 2000)
  ) {
    return jsonError(
      "Report information exceeds the allowed length.",
      400
    );
  }

  if (!isValidVisitorId(visitorId)) {
    return jsonError(
      "Invalid visitor ID.",
      400
    );
  }

  if (
    reporterEmail &&
    !isValidEmail(reporterEmail)
  ) {
    return jsonError(
      "Please provide a valid email address.",
      400
    );
  }

  try {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
      },
      select: {
        id: true,
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const report = await prisma.productReport.create({
      data: {
        productId: product.id,
        visitorId: visitorId || null,
        reporterName: reporterName || null,
        reporterEmail: reporterEmail || null,
        reason,
        message: message || null,
        status: "PENDING",
      },
      select: {
        id: true,
        reason: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Report submitted successfully. Thank you for helping us.",
        report,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error(
      "Product report submission failed:",
      error
    );

    return jsonError(
      "Could not submit your report.",
      500
    );
  }
}
