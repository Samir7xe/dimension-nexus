
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SELLER_ACTIONS = [
  "SUSPEND",
  "ACTIVATE",
  "VERIFY",
  "UNVERIFY",
  "SET_AUTO_PUBLISH",
] as const;

type SellerAction = (typeof SELLER_ACTIONS)[number];

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function cleanText(value: unknown, maxLength = 100): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function isSellerAction(value: string): value is SellerAction {
  return SELLER_ACTIONS.includes(value as SellerAction);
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
  const search = cleanText(params.get("search"), 100);
  const requestedStatus = cleanText(params.get("status"), 30).toUpperCase();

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

  const allowedStatuses = [
    "PENDING",
    "APPROVED",
    "REJECTED",
    "SUSPENDED",
  ] as const;

  if (
    requestedStatus &&
    !allowedStatuses.includes(
      requestedStatus as (typeof allowedStatuses)[number]
    )
  ) {
    return json(
      { success: false, message: "Invalid seller status." },
      400
    );
  }

  const status = requestedStatus
    ? (requestedStatus as (typeof allowedStatuses)[number])
    : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            {
              sellerName: {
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
              email: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            { phone: { contains: search } },
          ],
        }
      : {}),
  };

  try {
    const [
      sellers,
      total,
      pending,
      approved,
      rejected,
      suspended,
    ] = await Promise.all([
      prisma.sellerProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
            },
          },
          application: {
            select: {
              id: true,
              submittedAt: true,
              reviewedAt: true,
            },
          },
          verificationLogs: {
            orderBy: {
              createdAt: "desc",
            },
            take: 10,
          },
          _count: {
            select: {
              products: true,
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
      prisma.sellerProfile.count({ where }),
      prisma.sellerProfile.count({ where: { status: "PENDING" } }),
      prisma.sellerProfile.count({ where: { status: "APPROVED" } }),
      prisma.sellerProfile.count({ where: { status: "REJECTED" } }),
      prisma.sellerProfile.count({ where: { status: "SUSPENDED" } }),
    ]);

    return json({
      success: true,
      sellers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        total: pending + approved + rejected + suspended,
        pending,
        approved,
        rejected,
        suspended,
      },
    });
  } catch (error) {
    console.error("Admin seller list failed:", error);

    return json(
      {
        success: false,
        message: "Could not load seller accounts.",
      },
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
    return json(
      { success: false, message: "Invalid JSON request." },
      400
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json(
      { success: false, message: "Invalid seller data." },
      400
    );
  }

  const record = body as Record<string, unknown>;
  const sellerId = cleanText(record.sellerId, 100);
  const requestedAction = cleanText(record.action, 30).toUpperCase();
  const reason = cleanText(record.reason, 1000);

  if (!sellerId) {
    return json(
      { success: false, message: "Seller ID is required." },
      400
    );
  }

  if (!isSellerAction(requestedAction)) {
    return json(
      { success: false, message: "Invalid seller action." },
      400
    );
  }

  const action: SellerAction = requestedAction;

  if (
    action === "SET_AUTO_PUBLISH" &&
    typeof record.enabled !== "boolean"
  ) {
    return json(
      {
        success: false,
        message: "A valid Auto-Publish setting is required.",
      },
      400
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const seller = await tx.sellerProfile.findUnique({
        where: { id: sellerId },
        select: {
          id: true,
          status: true,
          isActive: true,
          isVerified: true,
          autoPublishFashionProducts: true,
        },
      });

      if (!seller) {
        return {
          error: "Seller account not found.",
          status: 404,
        } as const;
      }

      if (action === "SET_AUTO_PUBLISH") {
        const enabled = record.enabled as boolean;

        if (
          enabled &&
          (
            seller.status !== "APPROVED" ||
            !seller.isActive ||
            !seller.isVerified
          )
        ) {
          return {
            error:
              "Auto-Publish can only be enabled for an active, approved and verified seller.",
            status: 409,
          } as const;
        }

        const updatedSeller = await tx.sellerProfile.update({
          where: { id: sellerId },
          data: {
            autoPublishFashionProducts: enabled,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            _count: {
              select: {
                products: true,
              },
            },
          },
        });

        return {
          seller: updatedSeller,
          message: enabled
            ? "Fashion Auto-Publish enabled."
            : "Fashion Auto-Publish disabled.",
        } as const;
      }

      if (action === "SUSPEND" && seller.status !== "APPROVED") {
        return {
          error: "Only approved sellers can be suspended.",
          status: 409,
        } as const;
      }

      if (action === "ACTIVATE" && seller.status !== "SUSPENDED") {
        return {
          error: "Only suspended sellers can be activated.",
          status: 409,
        } as const;
      }

      if (action === "VERIFY" || action === "UNVERIFY") {
        const newVerified = action === "VERIFY";

        const updatedSeller = await tx.sellerProfile.update({
          where: { id: sellerId },
          data: {
            isVerified: newVerified,
            ...(newVerified === false
              ? { autoPublishFashionProducts: false }
              : {}),
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            _count: {
              select: {
                products: true,
              },
            },
          },
        });

        if (seller.isVerified !== newVerified) {
          await tx.sellerVerificationLog.create({
            data: {
              sellerId,
              adminEmail: session.email,
              previousVerified: seller.isVerified,
              newVerified,
              reason: reason || null,
            },
          });
        }

        return {
          seller: updatedSeller,
          message: newVerified
            ? seller.isVerified
              ? "Seller is already verified."
              : "Seller verified successfully."
            : seller.isVerified
              ? "Seller verification removed and Auto-Publish disabled."
              : "Seller is already unverified.",
        } as const;
      }

      const data =
        action === "SUSPEND"
          ? {
              status: "SUSPENDED" as const,
              isActive: false,
              suspendedAt: new Date(),
              autoPublishFashionProducts: false,
            }
          : {
              status: "APPROVED" as const,
              isActive: true,
              suspendedAt: null,
              autoPublishFashionProducts: false,
            };

      const updatedSeller = await tx.sellerProfile.update({
        where: { id: sellerId },
        data,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              products: true,
            },
          },
        },
      });

      return {
        seller: updatedSeller,
        message:
          action === "SUSPEND"
            ? "Seller account suspended and Auto-Publish disabled."
            : "Seller account activated. Auto-Publish remains disabled.",
      } as const;
    });

    if ("error" in result) {
      return json(
        { success: false, message: result.error },
        result.status
      );
    }

    return json({
      success: true,
      message: result.message,
      seller: result.seller,
    });
  } catch (error) {
    console.error("Admin seller update failed:", error);

    return json(
      {
        success: false,
        message: "Could not update seller account.",
      },
      500
    );
  }
}
