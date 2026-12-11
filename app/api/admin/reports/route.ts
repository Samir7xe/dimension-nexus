import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REPORT_STATUSES = [
  "PENDING",
  "REVIEWING",
  "RESOLVED",
  "DISMISSED",
] as const;

type ReportStatus = (typeof REPORT_STATUSES)[number];

function text(value: unknown, maxLength = 2000) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

async function isAdmin() {
  return (await getAdminSession()) !== null;
}

function responseError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) {
    return responseError("Unauthorized", 401);
  }

  const params = request.nextUrl.searchParams;

  const requestedStatus = text(
    params.get("status"),
    30
  ).toUpperCase();

  const productId = text(params.get("productId"), 100);
  const search = text(params.get("search"), 100);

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
    !REPORT_STATUSES.includes(
      requestedStatus as ReportStatus
    )
  ) {
    return responseError("Invalid report status.");
  }

  const status = requestedStatus
    ? (requestedStatus as ReportStatus)
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(productId ? { productId } : {}),
    ...(search
      ? {
          OR: [
            {
              reporterName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              reporterEmail: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              message: {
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
    const [
      reports,
      total,
      pending,
      reviewing,
      resolved,
      dismissed,
    ] = await Promise.all([
      prisma.productReport.findMany({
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
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.productReport.count({ where }),

      prisma.productReport.count({
        where: { status: "PENDING" },
      }),

      prisma.productReport.count({
        where: { status: "REVIEWING" },
      }),

      prisma.productReport.count({
        where: { status: "RESOLVED" },
      }),

      prisma.productReport.count({
        where: { status: "DISMISSED" },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        reports,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        stats: {
          total: pending + reviewing + resolved + dismissed,
          pending,
          reviewing,
          resolved,
          dismissed,
        },
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Admin reports loading failed:", error);

    return responseError(
      "Could not load product reports.",
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) {
    return responseError("Unauthorized", 401);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return responseError("Invalid JSON body.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return responseError("Invalid report data.");
  }

  const record = body as Record<string, unknown>;

  const id = text(record.id, 100);

  const hasStatus = Object.hasOwn(record, "status");
  const hasNotes = Object.hasOwn(record, "adminNotes");

  if (!id) {
    return responseError("Report ID is required.");
  }

  if (!hasStatus && !hasNotes) {
    return responseError(
      "Provide a status or admin notes to update."
    );
  }

  let status: ReportStatus | undefined;

  if (hasStatus) {
    const requestedStatus = text(
      record.status,
      30
    ).toUpperCase();

    if (
      !REPORT_STATUSES.includes(
        requestedStatus as ReportStatus
      )
    ) {
      return responseError("Invalid report status.");
    }

    status = requestedStatus as ReportStatus;
  }

  let adminNotes: string | undefined;

  if (hasNotes) {
    if (
      record.adminNotes !== null &&
      typeof record.adminNotes !== "string"
    ) {
      return responseError("Invalid admin notes.");
    }

    adminNotes = text(record.adminNotes, 5000);
  }

  try {
    const existing = await prisma.productReport.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return responseError("Report not found.", 404);
    }

    const report = await prisma.productReport.update({
      where: { id },
      data: {
        ...(status !== undefined
          ? {
              status,
              resolvedAt:
                status === "RESOLVED"
                  ? new Date()
                  : null,
            }
          : {}),
        ...(adminNotes !== undefined
          ? { adminNotes: adminNotes || null }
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
      },
    });

    return NextResponse.json({
      success: true,
      message: "Report updated successfully.",
      report,
    });
  } catch (error) {
    console.error("Admin report update failed:", error);

    return responseError(
      "Could not update this report.",
      500
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin())) {
    return responseError("Unauthorized", 401);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return responseError("Invalid JSON body.");
  }

  const id =
    body &&
    typeof body === "object" &&
    !Array.isArray(body)
      ? text((body as Record<string, unknown>).id, 100)
      : "";

  if (!id) {
    return responseError("Report ID is required.");
  }

  try {
    const existing = await prisma.productReport.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return responseError("Report not found.", 404);
    }

    await prisma.productReport.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully.",
      id,
    });
  } catch (error) {
    console.error("Admin report deletion failed:", error);

    return responseError(
      "Could not delete this report.",
      500
    );
  }
    }
      
