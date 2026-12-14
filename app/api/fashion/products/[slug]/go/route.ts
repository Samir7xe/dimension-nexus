
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const COOKIE_NAME = "dn_fashion_visitor";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function isValidVisitorId(value: string | undefined) {
  return Boolean(value && /^[a-f0-9-]{36}$/i.test(value));
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { slug } = await context.params;

    if (!slug || slug.length > 200) {
      return NextResponse.json(
        { success: false, message: "Invalid product." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
        category: {
          is: {
            slug: "fashion",
            isVisible: true,
          },
        },
        OR: [
          { sellerId: null },
          {
            seller: {
              is: {
                status: "APPROVED",
                isActive: true,
              },
            },
          },
        ],
      },
      select: {
        id: true,
        websiteUrl: true,
        accessUrl: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Fashion product not found." },
        { status: 404 }
      );
    }

    // Keep the Seller-provided URL unchanged.
    const targetUrl = product.websiteUrl || product.accessUrl;

    if (!targetUrl || !isSafeHttpUrl(targetUrl)) {
      return NextResponse.json(
        { success: false, message: "Affiliate URL is unavailable." },
        { status: 409 }
      );
    }

    const cookieVisitorId = request.cookies.get(COOKIE_NAME)?.value;
    const visitorId = isValidVisitorId(cookieVisitorId)
      ? cookieVisitorId
      : null;

    const rawReferrer = request.headers.get("referer");
    const referrer =
      rawReferrer && rawReferrer.length <= 2000
        ? rawReferrer
        : null;

    const rawUserAgent = request.headers.get("user-agent");
    const userAgent =
      rawUserAgent && rawUserAgent.length <= 1000
        ? rawUserAgent
        : null;

    await prisma.fashionGoClick.create({
      data: {
        productId: product.id,
        visitorId,
        targetUrl,
        referrer,
        userAgent,
      },
    });

    return NextResponse.json(
      { success: true },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Fashion Go Click tracking failed:", error);

    return NextResponse.json(
      { success: false, message: "Could not record shop click." },
      { status: 500 }
    );
  }
}
  
