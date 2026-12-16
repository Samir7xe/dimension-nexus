
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const COOKIE_NAME = "dn_fashion_visitor";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function getOrCreateVisitorId(request: NextRequest) {
  const existing = request.cookies.get(COOKIE_NAME)?.value;

  if (existing && /^[a-f0-9-]{36}$/i.test(existing)) {
    return {
      visitorId: existing,
      isNew: false,
    };
  }

  return {
    visitorId: randomUUID(),
    isNew: true,
  };
}

function attachVisitorCookie(
  response: NextResponse,
  visitorId: string,
  isNew: boolean
) {
  if (isNew) {
    response.cookies.set({
      name: COOKIE_NAME,
      value: visitorId,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });
  }

  return response;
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
        {
          success: false,
          message: "Invalid product.",
        },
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
        fashionAffiliateUrl: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message: "Fashion product not found.",
        },
        { status: 404 }
      );
    }

    const targetUrl = product.fashionAffiliateUrl;

    if (!targetUrl || !isSafeHttpUrl(targetUrl)) {
      return NextResponse.json(
        {
          success: false,
          message: "Affiliate URL is unavailable.",
        },
        { status: 409 }
      );
    }

    const { visitorId, isNew } = getOrCreateVisitorId(request);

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

    const response = NextResponse.json(
      { success: true },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );

    return attachVisitorCookie(response, visitorId, isNew);
  } catch (error) {
    console.error("Fashion Go Click tracking failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not record shop click.",
      },
      { status: 500 }
    );
  }
}
