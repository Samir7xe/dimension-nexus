
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  const pageValue = Number(
    request.nextUrl.searchParams.get("page") || 1
  );

  const limitValue = Number(
    request.nextUrl.searchParams.get("limit") || DEFAULT_LIMIT
  );

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? Math.min(pageValue, 100000)
      : 1;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, MAX_LIMIT)
      : DEFAULT_LIMIT;

  try {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
        OR: [
          { sellerId: null },
          {
            seller: {
              is: {
                status: "APPROVED",
                isActive: true,
              },
            },
          },
        ],
      },
      select: { id: true },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const where = {
      productId: product.id,
      status: "APPROVED" as const,
    };

    const [reviews, total, ratingSummary] = await Promise.all([
      prisma.productReview.findMany({
        where,
        select: {
          id: true,
          reviewerName: true,
          rating: true,
          title: true,
          comment: true,
          adminReply: true,
          repliedAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.productReview.count({ where }),

      prisma.productReview.aggregate({
        where,
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        reviews,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        summary: {
          averageRating: ratingSummary._avg.rating
            ? Number(ratingSummary._avg.rating.toFixed(2))
            : 0,
          totalReviews: ratingSummary._count.rating,
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Public review loading failed:", error);
    return jsonError("Could not load product reviews.", 500);
  }
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid review data.", 400);
  }

  const record = body as Record<string, unknown>;

  const rating = Number(record.rating);
  const reviewerName = cleanText(record.reviewerName, 80);
  const title = cleanText(record.title, 120);
  const comment = cleanText(record.comment, 3000);
  const visitorId = cleanText(record.visitorId, 100);

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return jsonError("Rating must be a whole number from 1 to 5.", 400);
  }

  if (!reviewerName) {
    return jsonError("Your name is required.", 400);
  }

  if (!title && !comment) {
    return jsonError("Please write a review title or comment.", 400);
  }

  if (
    (typeof record.reviewerName === "string" &&
      record.reviewerName.trim().length > 80) ||
    (typeof record.title === "string" &&
      record.title.trim().length > 120) ||
    (typeof record.comment === "string" &&
      record.comment.trim().length > 3000)
  ) {
    return jsonError("Review text exceeds the allowed length.", 400);
  }

  try {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
        OR: [
          { sellerId: null },
          {
            seller: {
              is: {
                status: "APPROVED",
                isActive: true,
              },
            },
          },
        ],
      },
      select: { id: true },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const review = await prisma.productReview.create({
      data: {
        productId: product.id,
        reviewerName,
        rating,
        title: title || null,
        comment: comment || null,
        visitorId: visitorId || null,
        status: "PENDING",
      },
      select: {
        id: true,
        rating: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Review submitted. It will appear after admin approval.",
        review,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Public review submission failed:", error);
    return jsonError("Could not submit your review.", 500);
  }
}
