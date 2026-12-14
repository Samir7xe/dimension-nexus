
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      googleId: true,
      facebookId: true,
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
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      status: true,
      isActive: true,
    },
  });

  if (!seller || seller.status !== "APPROVED" || !seller.isActive) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if (auth.error === "UNAUTHORIZED") {
      return json({
        success: false,
        message: "Please sign in with your seller account.",
      }, 401);
    }

    if (auth.error === "NOT_APPROVED") {
      return json({
        success: false,
        message: "Only approved and active sellers can submit products.",
      }, 403);
    }

    const fashionCategory = await prisma.category.findFirst({
      where: {
        slug: "fashion",
        isVisible: true,
      },
      select: {
        id: true,
        name: true,
        subcategories: {
          where: {
            isVisible: true,
          },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            displayOrder: true,
          },
          orderBy: [
            { displayOrder: "asc" },
            { name: "asc" },
          ],
        },
      },
    });

    if (!fashionCategory) {
      return json({
        success: true,
        collections: [],
        categories: [],
        message: "Fashion categories are not configured yet.",
      });
    }

    const collections = await prisma.fashionCollection.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        displayOrder: true,
      },
      orderBy: [
        { displayOrder: "asc" },
        { name: "asc" },
      ],
    });

    return json({
      success: true,
      collections,
      categories: fashionCategory.subcategories,
    });
  } catch (error) {
    console.error("Seller Fashion options API failed:", error);

    return json({
      success: false,
      message: "Could not load Fashion upload options.",
    }, 500);
  }
}
