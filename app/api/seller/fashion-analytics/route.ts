
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type EventRecord = {
  productId: string;
  createdAt: Date;
};

type ProductRecord = {
  id: string;
  name?: string | null;
  title?: string | null;
  status?: string | null;
  createdAt?: Date;
};

const DAY = 24 * 60 * 60 * 1000;

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    include: { seller: true },
  });

  if (
    !user ||
    !user.googleId ||
    user.googleId !== session.googleId ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return null;
  }

  const seller = user.seller;

  if (
    !seller ||
    seller.status !== "APPROVED" ||
    !seller.isActive
  ) {
    return null;
  }

  return seller;
}

function getDelegate(name: string): any {
  return (prisma as any)[name] ?? null;
}

async function getEvents(
  delegateNames: string[],
  productIds: string[],
  since?: Date,
): Promise<EventRecord[]> {
  if (!productIds.length) return [];

  for (const name of delegateNames) {
    const delegate = getDelegate(name);

    if (!delegate?.findMany) continue;

    try {
      return await delegate.findMany({
        where: {
          productId: { in: productIds },
          ...(since ? { createdAt: { gte: since } } : {}),
        },
        select: {
          productId: true,
          createdAt: true,
        },
      });
    } catch {
      continue;
    }
  }

  return [];
}

function countByProduct(events: EventRecord[]) {
  const counts: Record<string, number> = {};

  for (const event of events) {
    counts[event.productId] = (counts[event.productId] ?? 0) + 1;
  }

  return counts;
}

export async function GET() {
  try {
    const seller = await getApprovedSeller();

    if (!seller) {
      return NextResponse.json(
        { success: false, message: "Unauthorized seller access." },
        { status: 401 },
      );
    }

    const productDelegate = getDelegate("product");

    if (!productDelegate?.findMany) {
      return NextResponse.json(
        { success: false, message: "Product service is unavailable." },
        { status: 500 },
      );
    }

    const products: ProductRecord[] = await productDelegate.findMany({
      where: { sellerId: seller.id },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const productIds = products.map((product) => product.id);
    const thirtyDaysAgo = new Date(Date.now() - 30 * DAY);
    const sevenDaysAgo = new Date(Date.now() - 7 * DAY);

    const [
      allViews,
      recentViews,
      allLikes,
      allClicks,
      recentClicks,
    ] = await Promise.all([
      getEvents(
        ["fashionProductView", "productView"],
        productIds,
      ),
      getEvents(
        ["fashionProductView", "productView"],
        productIds,
        thirtyDaysAgo,
      ),
      getEvents(
        ["fashionProductLike", "fashionLike"],
        productIds,
      ),
      getEvents(
        ["fashionGoClick", "fashionProductClick"],
        productIds,
      ),
      getEvents(
        ["fashionGoClick", "fashionProductClick"],
        productIds,
        thirtyDaysAgo,
      ),
    ]);

    const viewCounts = countByProduct(allViews);
    const likeCounts = countByProduct(allLikes);
    const clickCounts = countByProduct(allClicks);
    const recentViewCounts = countByProduct(recentViews);
    const recentClickCounts = countByProduct(recentClicks);

    const productPerformance = products.map((product) => ({
      productId: product.id,
      name: product.name ?? product.title ?? "Untitled Product",
      status: product.status ?? "UNKNOWN",
      views: viewCounts[product.id] ?? 0,
      likes: likeCounts[product.id] ?? 0,
      goClicks: clickCounts[product.id] ?? 0,
      viewsLast30Days: recentViewCounts[product.id] ?? 0,
      goClicksLast30Days: recentClickCounts[product.id] ?? 0,
      createdAt: product.createdAt ?? null,
    }));

    const popularProducts = [...productPerformance]
      .sort(
        (a, b) =>
          b.goClicks - a.goClicks ||
          b.views - a.views ||
          b.likes - a.likes,
      )
      .slice(0, 10);

    const recentPerformance = productPerformance
      .filter(
        (product) =>
          product.viewsLast30Days > 0 ||
          product.goClicksLast30Days > 0,
      )
      .sort(
        (a, b) =>
          b.goClicksLast30Days - a.goClicksLast30Days ||
          b.viewsLast30Days - a.viewsLast30Days,
      )
      .slice(0, 10);

    const statusCounts = {
      total: products.length,
      pending: products.filter(
        (p) => p.status === "PENDING",
      ).length,
      published: products.filter(
        (p) => p.status === "PUBLISHED",
      ).length,
      declined: products.filter(
        (p) => p.status === "DECLINED",
      ).length,
    };

    return NextResponse.json({
      success: true,
      generatedAt: new Date().toISOString(),
      period: "30 days",
      summary: {
        products: statusCounts,
        totalViews: allViews.length,
        totalLikes: allLikes.length,
        totalGoClicks: allClicks.length,
        viewsLast30Days: recentViews.length,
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
      { status: 500 },
    );
  }
}
