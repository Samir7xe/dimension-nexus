import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: Record<string, unknown>, status = 200) {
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
          message: "Please sign in to view your analytics.",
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
        email: true,
        googleId: true,
        sellerProfile: {
          select: {
            id: true,
            status: true,
            isActive: true,
          },
        },
      },
    });

    if (
      !user ||
      !user.googleId ||
      user.googleId !== session.googleId ||
      user.email.toLowerCase() !== session.email.toLowerCase()
    ) {
      return json(
        {
          success: false,
          message: "Your seller session is no longer valid.",
        },
        401
      );
    }

    const seller = user.sellerProfile;

    if (
      !seller ||
      seller.status !== "APPROVED" ||
      !seller.isActive
    ) {
      return json(
        {
          success: false,
          message: "An active approved seller account is required.",
        },
        403
      );
    }

    const productWhere = {
      sellerId: seller.id,
      type: "FASHION" as const,
    };

    const [
      totalProducts,
      publishedProducts,
      pendingProducts,
      draftProducts,
      archivedProducts,
      totalViews,
      totalLikes,
      totalShopClicks,
      recentProducts,
    ] = await Promise.all([
      prisma.product.count({
        where: productWhere,
      }),

      prisma.product.count({
        where: {
          ...productWhere,
          publishStatus: "published",
          isVisible: true,
        },
      }),

      prisma.product.count({
        where: {
          ...productWhere,
          status: "PENDING",
        },
      }),

      prisma.product.count({
        where: {
          ...productWhere,
          publishStatus: "draft",
        },
      }),

      prisma.product.count({
        where: {
          ...productWhere,
          publishStatus: "archived",
        },
      }),

      prisma.productView.count({
        where: {
          product: productWhere,
        },
      }),

      prisma.fashionProductLike.count({
        where: {
          product: productWhere,
        },
      }),

      prisma.fashionGoClick.count({
        where: {
          product: productWhere,
        },
      }),

      prisma.product.findMany({
        where: productWhere,
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          publishStatus: true,
          isVisible: true,
          createdAt: true,
          _count: {
            select: {
              views: true,
              fashionLikes: true,
              fashionGoClicks: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),
    ]);

    return json({
      success: true,
      analytics: {
        totalProducts,
        publishedProducts,
        pendingProducts,
        draftProducts,
        archivedProducts,
        totalViews,
        totalLikes,
        totalShopClicks,
      },
      recentProducts: recentProducts.map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        status: product.status,
        publishStatus: product.publishStatus,
        isVisible: product.isVisible,
        createdAt: product.createdAt,
        views: product._count.views,
        likes: product._count.fashionLikes,
        shopClicks: product._count.fashionGoClicks,
      })),
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Seller Fashion analytics failed:", error);

    return json(
      {
        success: false,
        message: "Could not load Fashion analytics. Please try again.",
      },
      500
    );
  }
          }
