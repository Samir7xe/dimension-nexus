
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function GET() {
  try {
    const session = await getSellerSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Unauthorized seller access." },
        { status: 401 }
      );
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

    if (
      !user ||
      user.email.toLowerCase() !== session.email.toLowerCase()
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid seller session." },
        { status: 401 }
      );
    }

    const validProvider =
      session.provider === "google"
        ? user.googleId === session.providerId
        : user.facebookId === session.providerId;

    if (!validProvider) {
      return NextResponse.json(
        { success: false, message: "Seller identity verification failed." },
        { status: 401 }
      );
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
    });

    if (
      !seller ||
      seller.status !== "APPROVED" ||
      !seller.isActive
    ) {
      return NextResponse.json(
        { success: false, message: "Seller account is not approved or active." },
        { status: 403 }
      );
    }

    const products = await prisma.product.findMany({
      where: {
        sellerId: seller.id,
        type: "FASHION",
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        publishStatus: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const productIds = products.map((product) => product.id);

    if (productIds.length === 0) {
      return NextResponse.json({
        success: true,
        generatedAt: new Date().toISOString(),
        period: "30 days",
        summary: {
          products: {
            total: 0,
            draft: 0,
            published: 0,
            archived: 0,
          },
          totalViews: 0,
          totalLikes: 0,
          totalGoClicks: 0,
          viewsLast30Days: 0,
          likesLast30Days: 0,
          goClicksLast30Days: 0,
        },
        popularProducts: [],
        recentPerformance: [],
        products: [],
      });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * DAY);

    const [
      allViews,
      recentViews,
      allLikes,
      recentLikes,
      allClicks,
      recentClicks,
    ] = await Promise.all([
      prisma.productView.findMany({
        where: { productId: { in: productIds } },
        select: { productId: true },
      }),

      prisma.productView.findMany({
        where: {
          productId: { in: productIds },
          createdAt: { gte: thirtyDaysAgo },
        },
        select: { productId: true },
      }),

      prisma.fashionProductLike.findMany({
        where: { productId: { in: productIds } },
        select: { productId: true },
      }),

      prisma.fashionProductLike.findMany({
        where: {
          productId: { in: productIds },
          createdAt: { gte: thirtyDaysAgo },
        },
        select: { productId: true },
      }),

      prisma.fashionGoClick.findMany({
        where: { productId: { in: productIds } },
        select: { productId: true },
      }),

      prisma.fashionGoClick.findMany({
        where: {
          productId: { in: productIds },
          createdAt: { gte: thirtyDaysAgo },
        },
        select: { productId: true },
      }),
    ]);

    function countByProduct(
      records: { productId: string }[]
    ): Record<string, number> {
      const counts: Record<string, number> = {};

      for (const record of records) {
        counts[record.productId] =
          (counts[record.productId] ?? 0) + 1;
      }

      return counts;
    }

    const viewCounts = countByProduct(allViews);
    const recentViewCounts = countByProduct(recentViews);
    const likeCounts = countByProduct(allLikes);
    const recentLikeCounts = countByProduct(recentLikes);
    const clickCounts = countByProduct(allClicks);
    const recentClickCounts = countByProduct(recentClicks);

    const productPerformance = products.map((product) => ({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      status: product.status,
      publishStatus: product.publishStatus,
      views: viewCounts[product.id] ?? 0,
      likes: likeCounts[product.id] ?? 0,
      goClicks: clickCounts[product.id] ?? 0,
      viewsLast30Days: recentViewCounts[product.id] ?? 0,
      likesLast30Days: recentLikeCounts[product.id] ?? 0,
      goClicksLast30Days: recentClickCounts[product.id] ?? 0,
      createdAt: product.createdAt,
    }));

    const popularProducts = [...productPerformance]
      .sort(
        (a, b) =>
          b.goClicks - a.goClicks ||
          b.views - a.views ||
          b.likes - a.likes
      )
      .slice(0, 10);

    const recentPerformance = [...productPerformance]
      .filter(
        (product) =>
          product.viewsLast30Days > 0 ||
          product.likesLast30Days > 0 ||
          product.goClicksLast30Days > 0
      )
      .sort(
        (a, b) =>
          b.goClicksLast30Days - a.goClicksLast30Days ||
          b.viewsLast30Days - a.viewsLast30Days ||
          b.likesLast30Days - a.likesLast30Days
      )
      .slice(0, 10);

    const productStats = {
      total: products.length,
      draft: products.filter(
        (product) => product.publishStatus === "draft"
      ).length,
      published: products.filter(
        (product) => product.publishStatus === "published"
      ).length,
      archived: products.filter(
        (product) => product.publishStatus === "archived"
      ).length,
    };

    return NextResponse.json({
      success: true,
      generatedAt: new Date().toISOString(),
      period: "30 days",
      summary: {
        products: productStats,
        totalViews: allViews.length,
        totalLikes: allLikes.length,
        totalGoClicks: allClicks.length,
        viewsLast30Days: recentViews.length,
        likesLast30Days: recentLikes.length,
        goClicksLast30Days: recentClicks.length,
      },
      popularProducts,
      recentPerformance,
      products: productPerformance,
    });
  } catch (error) {
    console.error("Seller fashion analytics error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load fashion analytics.",
      },
      { status: 500 }
    );
  }
}
