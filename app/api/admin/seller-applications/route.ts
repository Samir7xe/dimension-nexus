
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

type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
type ReviewAction = (typeof REVIEW_ACTIONS)[number];

function text(value: unknown, maxLength = 2000): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function validStatus(value: string): value is ApplicationStatus {
  return APPLICATION_STATUSES.includes(value as ApplicationStatus);
}

function validAction(value: string): value is ReviewAction {
  return REVIEW_ACTIONS.includes(value as ReviewAction);
}

function unauthorized() {
  return json(
    { success: false, message: "Admin authentication required." },
    401
  );
}

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const params = request.nextUrl.searchParams;
  const requestedStatus = text(params.get("status"), 30).toUpperCase();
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
    return json({ success: false, message: "Invalid application status." }, 400);
  }

  const status: ApplicationStatus | undefined = requestedStatus
    ? requestedStatus as ApplicationStatus
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { applicantName: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
            { businessName: { contains: search, mode: "insensitive" as const } },
            { phone: { contains: search } },
            { city: { contains: search, mode: "insensitive" as const } },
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
            select: { id: true, name: true, email: true, googleId: true },
          },
          reviewedBy: {
            select: { id: true, name: true, email: true },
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
      prisma.sellerApplication.count({ where: { status: "PENDING" } }),
      prisma.sellerApplication.count({ where: { status: "APPROVED" } }),
      prisma.sellerApplication.count({ where: { status: "REJECTED" } }),
      prisma.sellerApplication.count({ where: { status: "WITHDRAWN" } }),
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
    console.error("Admin seller application list failed:", error);
    return json(
      { success: false, message: "Could not load seller applications." },
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid JSON request." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ success: false, message: "Invalid application data." }, 400);
  }

  const record = body as Record<string, unknown>;
  const id = text(record.id, 100);
  const requestedStatus = text(record.status, 30).toUpperCase();
  const adminNote = text(record.adminNote, 2000);

  if (!id) {
    return json({ success: false, message: "Application ID is required." }, 400);
  }

  if (!validAction(requestedStatus)) {
    return json({ success: false, message: "Choose APPROVED or REJECTED." }, 400);
  }

  const nextStatus: ReviewAction = requestedStatus;

  try {
    const admin = await prisma.adminAccount.findUnique({
      where: { email: session.email },
      select: { id: true },
    });

    const result = await prisma.$transaction(async (tx) => {
      const application = await tx.sellerApplication.findUnique({
        where: { id },
      });

      if (!application) return { error: "NOT_FOUND" as const };

      if (application.status === "WITHDRAWN") {
        return { error: "WITHDRAWN" as const };
      }

      let linkedUserId = application.userId;

      if (nextStatus === "APPROVED") {
        let verifiedUser = null;

        if (application.userId) {
          verifiedUser = await tx.user.findUnique({
            where: { id: application.userId },
            select: { id: true, email: true, googleId: true },
          });
        }

        if (
          !verifiedUser ||
          !verifiedUser.googleId ||
          verifiedUser.email.trim().toLowerCase() !==
            application.email.trim().toLowerCase()
        ) {
          verifiedUser = await tx.user.findFirst({
            where: {
              email: {
                equals: application.email.trim(),
                mode: "insensitive",
              },
              googleId: { not: null },
            },
            select: { id: true, email: true, googleId: true },
          });
        }

        if (
          !verifiedUser ||
          !verifiedUser.googleId ||
          verifiedUser.email.trim().toLowerCase() !==
            application.email.trim().toLowerCase()
        ) {
          return { error: "ACCOUNT_LINK_REQUIRED" as const };
        }

        linkedUserId = verifiedUser.id;

        const existingProfile = await tx.sellerProfile.findUnique({
          where: { userId: linkedUserId },
          select: { id: true, applicationId: true },
        });

        if (
          existingProfile?.applicationId &&
          existingProfile.applicationId !== application.id
        ) {
          return { error: "PROFILE_CONFLICT" as const };
        }

        const now = new Date();

        if (!existingProfile) {
          await tx.sellerProfile.create({
            data: {
              userId: linkedUserId,
              applicationId: application.id,
              sellerName: application.applicantName,
              businessName: application.businessName,
              email: application.email.trim().toLowerCase(),
              phone: application.phone,
              description: application.description,
              websiteUrl: application.websiteUrl,
              socialLinks: application.socialLinks ?? undefined,
              status: "APPROVED",
              isActive: true,
              isVerified: false,
              approvedAt: now,
            },
          });
        } else {
          await tx.sellerProfile.update({
            where: { id: existingProfile.id },
            data: {
              applicationId: application.id,
              sellerName: application.applicantName,
              businessName: application.businessName,
              email: application.email.trim().toLowerCase(),
              phone: application.phone,
              description: application.description,
              websiteUrl: application.websiteUrl,
              socialLinks: application.socialLinks ?? undefined,
              status: "APPROVED",
              isActive: true,
              suspendedAt: null,
              approvedAt: now,
            },
          });
        }
      }

      const updatedApplication = await tx.sellerApplication.update({
        where: { id },
        data: {
          status: nextStatus,
          adminNote: adminNote || null,
          reviewedAt: new Date(),
          reviewedById: admin?.id || null,
          ...(nextStatus === "APPROVED" && linkedUserId
            ? { userId: linkedUserId }
            : {}),
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, googleId: true },
          },
          reviewedBy: {
            select: { id: true, name: true, email: true },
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

      return {
        application: updatedApplication,
        linkedUserId,
      };
    });

    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return json({ success: false, message: "Seller application not found." }, 404);
      }

      if (result.error === "WITHDRAWN") {
        return json({ success: false, message: "A withdrawn application cannot be reviewed." }, 409);
      }

      if (result.error === "ACCOUNT_LINK_REQUIRED") {
        return json({
          success: false,
          message: "Approval blocked. The applicant must sign in with the same verified Google account before approval.",
          requiresAccountLinking: true,
        }, 409);
      }

      return json({
        success: false,
        message: "This Google account already has a seller profile linked to another application. Review it before proceeding.",
      }, 409);
    }

    return json({
      success: true,
      message: nextStatus === "APPROVED"
        ? "Application approved and seller profile created or updated successfully."
        : "Seller application rejected successfully.",
      application: result.application,
      sellerProfileCreated: nextStatus === "APPROVED",
      requiresAccountLinking: false,
    });
  } catch (error) {
    console.error("Seller application review failed:", error);
    return json(
      { success: false, message: "Could not update the seller application." },
      500
    );
  }
}
