import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REVIEW_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

type ReviewStatus = (typeof REVIEW_STATUSES)[number];

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

async function isAdmin() {
  const session = await getAdminSession();
  return session !== null;
}

function unauthorized() {
  return NextResponse.json(
    { success: false, message: "Unauthorized" },
    { status: 401 }
  );
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) {
    return unauthorized();
  }

  const params = request.nextUrl.searchParams;
  const requestedStatus = text(params.get("status")).toUpperCase();
  const productId = text(params.get("productId"));
  const search = text(params.get("search")).slice(0, 100);

  const pageValue = Number(params.get("page") || 1);
  const limitValue = Number(params.get("limit") || 20);

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? Math.min(pageValue, 100000)
      : 1;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 100)
      : 20;

  if (
    requestedStatus &&
    !REVIEW_STATUSES.includes(requestedStatus as ReviewStatus)
  ) {
    return NextResponse.json(
      { success: false, message: "Invalid review status." },
      { status: 400 }
    );
  }

  const status = requestedStatus
    ? (requestedStatus as ReviewStatus)
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(productId ? { productId } : {}),
    ...(search
      ? {
          OR: [
            {
              reviewerName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              title: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              comment: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              product: {
                is: {
                  name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
            {
              product: {
                is: {
                  slug: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  try {
    const [reviews, total, pending, approved, rejected] =
      await Promise.all([
        prisma.productReview.findMany({
          where,
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                type: true,
              },
            },
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),

        prisma.productReview.count({ where }),

        prisma.productReview.count({
          where: { status: "PENDING" },
        }),

        prisma.productReview.count({
          where: { status: "APPROVED" },
        }),

        prisma.productReview.count({
          where: { status: "REJECTED" },
        }),
      ]);

    return NextResponse.json({
      success: true,
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        total: pending + approved + rejected,
        pending,
        approved,
        rejected,
      },
    });
  } catch (error) {
    console.error("Admin review list failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load product reviews.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) {
    return unauthorized();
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
      { success: false, message: "Invalid review data." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const id = text(record.id);

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Review ID is required." },
      { status: 400 }
    );
  }

  const hasStatus = Object.prototype.hasOwnProperty.call(
    record,
    "status"
  );

  const hasReply = Object.prototype.hasOwnProperty.call(
    record,
    "adminReply"
  );

  if (!hasStatus && !hasReply) {
    return NextResponse.json(
      {
        success: false,
        message: "Provide a review status or admin reply to update.",
      },
      { status: 400 }
    );
  }

  let status: ReviewStatus | undefined;

  if (hasStatus) {
    const requestedStatus = text(record.status).toUpperCase();

    if (
      !REVIEW_STATUSES.includes(requestedStatus as ReviewStatus)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid review status." },
        { status: 400 }
      );
    }

    status = requestedStatus as ReviewStatus;
  }

  let adminReply: string | undefined;

  if (hasReply) {
    if (
      record.adminReply !== null &&
      typeof record.adminReply !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid admin reply." },
        { status: 400 }
      );
    }

    adminReply = text(record.adminReply);

    if (adminReply.length > 5000) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin reply cannot exceed 5000 characters.",
        },
        { status: 400 }
      );
    }
  }

  try {
    const existing = await prisma.productReview.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Review not found." },
        { status: 404 }
      );
    }

    const review = await prisma.productReview.update({
      where: { id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(adminReply !== undefined
          ? {
              adminReply: adminReply || null,
              repliedAt: adminReply ? new Date() : null,
            }
          : {}),
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Review updated successfully.",
      review,
    });
  } catch (error) {
    console.error("Admin review update failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not update this review.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin())) {
    return unauthorized();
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

  const id =
    body && typeof body === "object" && !Array.isArray(body)
      ? text((body as Record<string, unknown>).id)
      : "";

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Review ID is required." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.productReview.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Review not found." },
        { status: 404 }
      );
    }

    await prisma.productReview.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("Admin review deletion failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not delete this review.",
      },
      { status: 500 }
    );
  }
    }
