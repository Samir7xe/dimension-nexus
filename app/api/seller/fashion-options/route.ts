import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function json(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (
    !session ||
    (session.provider !== "google" &&
      session.provider !== "facebook")
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      id: true,
      email: true,
      googleId: true,
      facebookId: true,
    },
  });

  if (!user) {
    return { error: "UNAUTHORIZED" as const };
  }

  const linkedProviderId =
    session.provider === "facebook"
      ? user.facebookId
      : user.googleId;

  if (
    !linkedProviderId ||
    linkedProviderId !== session.providerId ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: {
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
      isActive: true,
    },
  });

  if (
    !seller ||
    seller.status !== "APPROVED" ||
    !seller.isActive
  ) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

function authError(
  error: "UNAUTHORIZED" | "NOT_APPROVED"
) {
  if (error === "UNAUTHORIZED") {
    return json(
      {
        success: false,
        message: "Please sign in with your seller account.",
      },
      401
    );
  }

  return json(
    {
      success: false,
      message:
        "Only approved and active sellers can load Fashion upload options.",
    },
    403
  );
}

export async function GET() {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
      return authError(auth.error);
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
            {
              displayOrder: "asc",
            },
            {
              name: "asc",
            },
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
        {
          displayOrder: "asc",
        },
        {
          name: "asc",
        },
      ],
    });

    return json({
      success: true,
      collections,
      categories: fashionCategory.subcategories,
    });
  } catch (error) {
    console.error(
      "Seller Fashion options API failed:",
      error
    );

    return json(
      {
        success: false,
        message: "Could not load Fashion upload options.",
      },
      500
    );
  }
}
