import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const APPLICATION_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
] as const;

const REVIEW_ACTIONS = ["APPROVED", "REJECTED"] as const;

type ApplicationStatus =
  (typeof APPLICATION_STATUSES)[number];

type ReviewAction =
  (typeof REVIEW_ACTIONS)[number];

function text(value: unknown, maxLength = 2000): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function json(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function validStatus(
  value: string
): value is ApplicationStatus {
  return APPLICATION_STATUSES.includes(
    value as ApplicationStatus
  );
}

function validAction(
  value: string
): value is ReviewAction {
  return REVIEW_ACTIONS.includes(
    value as ReviewAction
  );
}

async function getAuthenticatedAdmin() {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  return session;
}

function unauthorized() {
  return json(
    {
      success: false,
      message: "Admin authentication required.",
    },
    401
  );
}

export async function GET(request: NextRequest) {
  const session = await getAuthenticatedAdmin();

  if (!session) {
    return unauthorized();
  }

  const params = request.nextUrl.searchParams;

  const requestedStatus = text(
    params.get("status"),
    30
  ).toUpperCase();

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

  if (requestedStatus && !validStatus(requestedStatus)) {
    return json(
      {
        success: false,
        message: "Invalid application status.",
      },
      400
    );
  }

  const status = requestedStatus
    ? requestedStatus
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            {
              applicantName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              businessName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              phone: {
                contains: search,
              },
            },
            {
              city: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  try {
    const [
      applications,
      total,
      pending,
      approved,
      rejected,
      withdrawn,
    ] = await Promise.all([
      prisma.sellerApplication.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          reviewedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          sellerProfile: {
            select: {
              id: true,
              status: true,
              isActive: true,
              isVerified: true,
            },
          },
        },
        orderBy: [
          { submittedAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.sellerApplication.count({ where }),

      prisma.sellerApplication.count({
        where: { status: "PENDING" },
      }),

      prisma.sellerApplication.count({
        where: { status: "APPROVED" },
      }),

      prisma.sellerApplication.count({
        where: { status: "REJECTED" },
      }),

      prisma.sellerApplication.count({
        where: { status: "WITHDRAWN" },
      }),
    ]);

    return json({
      success: true,
      applications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        total: pending + approved + rejected + withdrawn,
        pending,
        approved,
        rejected,
        withdrawn,
      },
    });
  } catch (error) {
    console.error(
      "Admin seller application list failed:",
      error
    );

    return json(
      {
        success: false,
        message: "Could not load seller applications.",
      },
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getAuthenticatedAdmin();

  if (!session) {
    return unauthorized();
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

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return json(
      {
        success: false,
        message: "Invalid application data.",
      },
      400
    );
  }

  const record = body as Record<string, unknown>;

  const id = text(record.id, 100);
  const requestedStatus = text(
    record.status,
    30
  ).toUpperCase();

  const adminNote = text(record.adminNote, 2000);

  if (!id) {
    return json(
      {
        success: false,
        message: "Application ID is required.",
      },
      400
    );
  }

  if (!validAction(requestedStatus)) {
    return json(
      {
        success: false,
        message: "Choose APPROVED or REJECTED.",
      },
      400
    );
  }

  try {
    const admin = await prisma.adminAccount.findUnique({
      where: {
        email: session.email,
      },
      select: {
        id: true,
      },
    });

    const result = await prisma.$transaction(
      async (tx) => {
        const application =
          await tx.sellerApplication.findUnique({
            where: { id },
          });

        if (!application) {
          return {
            error: "NOT_FOUND" as const,
          };
        }

        if (application.status === "WITHDRAWN") {
          return {
            error: "WITHDRAWN" as const,
          };
        }

        const updatedApplication =
          await tx.sellerApplication.update({
            where: { id },
            data: {
              status: requestedStatus,
              adminNote: adminNote || null,
              reviewedAt: new Date(),
              reviewedById: admin?.id || null,
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              reviewedBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              sellerProfile: {
                select: {
                  id: true,
                  status: true,
                  isActive: true,
                  isVerified: true,
                },
              },
            },
          });

        let profileCreated = false;

        if (
          requestedStatus === "APPROVED" &&
          application.userId
        ) {
          const existingProfile =
            await tx.sellerProfile.findUnique({
              where: {
                userId: application.userId,
              },
              select: {
                id: true,
                applicationId: true,
              },
            });

          if (!existingProfile) {
            await tx.sellerProfile.create({
              data: {
                userId: application.userId,
                applicationId: application.id,
                sellerName: application.applicantName,
                businessName: application.businessName,
                email: application.email,
                phone: application.phone,
                description: application.description,
                websiteUrl: application.websiteUrl,
                socialLinks:
                  application.socialLinks ?? undefined,
                status: "APPROVED",
                isActive: true,
                isVerified: false,
                approvedAt: new Date(),
              },
            });

            profileCreated = true;
          } else if (
            !existingProfile.applicationId ||
            existingProfile.applicationId === application.id
          ) {
            await tx.sellerProfile.update({
              where: {
                id: existingProfile.id,
              },
              data: {
                applicationId: application.id,
                status: "APPROVED",
                isActive: true,
                approvedAt: new Date(),
              },
            });
          }
        }

        return {
          application: updatedApplication,
          profileCreated,
        };
      }
    );

    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return json(
          {
            success: false,
            message: "Seller application not found.",
          },
          404
        );
      }

      return json(
        {
          success: false,
          message: "A withdrawn application cannot be reviewed.",
        },
        409
      );
    }

    return json({
      success: true,
      message:
        requestedStatus === "APPROVED"
          ? "Seller application approved successfully."
          : "Seller application rejected successfully.",
      application: result.application,
      sellerProfileCreated: result.profileCreated,
    });
  } catch (error) {
    console.error(
      "Seller application review failed:",
      error
    );

    return json(
      {
        success: false,
        message:
          "Could not update the seller application.",
      },
      500
    );
  }
    }
      
