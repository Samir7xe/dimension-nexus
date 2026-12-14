
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  clearSellerSession,
  getSellerSession,
} from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET() {
  try {
    const session = await getSellerSession();

    if (!session) {
      return json(
        {
          success: false,
          message: "Please sign in with Google or Facebook.",
        },
        401
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        id: session.userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        googleId: true,
        facebookId: true,

        sellerProfile: {
          select: {
            id: true,
            sellerName: true,
            businessName: true,
            email: true,
            status: true,
            isActive: true,
            isVerified: true,
            approvedAt: true,
            suspendedAt: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                products: true,
              },
            },
          },
        },

        sellerApplications: {
          orderBy: {
            submittedAt: "desc",
          },
          take: 1,
          select: {
            id: true,
            businessName: true,
            status: true,
            adminNote: true,
            submittedAt: true,
            reviewedAt: true,
          },
        },
      },
    });

    const linkedProviderId =
      session.provider === "facebook"
        ? user?.facebookId
        : user?.googleId;

    if (
      !user ||
      !linkedProviderId ||
      linkedProviderId !== session.providerId ||
      user.email.toLowerCase() !== session.email.toLowerCase()
    ) {
      await clearSellerSession();

      return json(
        {
          success: false,
          message:
            "Your login session is no longer valid. Please sign in again.",
        },
        401
      );
    }

    return json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        provider: session.provider,
      },
      sellerProfile: user.sellerProfile,
      application: user.sellerApplications[0] || null,
    });
  } catch (error) {
    console.error("Seller account verification failed:", error);

    return json(
      {
        success: false,
        message:
          "Could not load your seller account. Please try again.",
      },
      500
    );
  }
}
