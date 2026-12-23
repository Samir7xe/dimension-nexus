import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const COOKIE_NAME = "dn_fashion_visitor";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
};

type RouteContext = {
  params: Promise<{ slug: string }>;
};

type PublicFashionProduct = {
  id: string;
  fashionAffiliateUrl: string | null;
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

    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

function getSafeAffiliateUrl(value: string | null) {
  if (!value || value.length > 4096) {
    return null;
  }

  if (!isSafeHttpUrl(value)) {
    return null;
  }

  return new URL(value).toString();
}

async function findPublicFashionProduct(slug: string) {
  return prisma.product.findFirst({
    where: {
      slug,
      type: "FASHION",
      publishStatus: "published",
      isVisible: true,
      category: {
        is: {
          scope: "FASHION",
          isVisible: true,
        },
      },
    },
    select: {
      id: true,
      fashionAffiliateUrl: true,
    },
  });
}

async function recordFashionShopClick(
  request: NextRequest,
  product: PublicFashionProduct,
  visitorId: string,
  targetUrl: string
) {
  const rawReferrer = request.headers.get("referer");
  const rawUserAgent = request.headers.get("user-agent");

  const referrer =
    rawReferrer && rawReferrer.length <= 2000
      ? rawReferrer
      : null;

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
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: NO_CACHE_HEADERS,
    }
  );
}

/**
 * GET:
 * Records the shop click and redirects the visitor
 * to the product's validated affiliate destination.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { slug } = await context.params;

    if (
      !slug ||
      slug.length > 200 ||
      slug.includes("/")
    ) {
      return jsonError("Invalid product.", 400);
    }

    const product = await findPublicFashionProduct(slug);

    if (!product) {
      return jsonError(
        "Fashion product not found.",
        404
      );
    }

    const targetUrl = getSafeAffiliateUrl(
      product.fashionAffiliateUrl
    );

    if (!targetUrl) {
      return jsonError(
        "Affiliate URL is unavailable.",
        409
      );
    }

    const { visitorId, isNew } =
      getOrCreateVisitorId(request);

    try {
      await recordFashionShopClick(
        request,
        product,
        visitorId,
        targetUrl
      );
    } catch (trackingError) {
      // Analytics failure must not block a valid shop destination.
      console.error(
        "Fashion shop click tracking failed:",
        trackingError
      );
    }

    const response = NextResponse.redirect(
      targetUrl,
      {
        status: 302,
        headers: {
          ...NO_CACHE_HEADERS,
          "Referrer-Policy": "strict-origin-when-cross-origin",
        },
      }
    );

    return attachVisitorCookie(
      response,
      visitorId,
      isNew
    );
  } catch (error) {
    console.error(
      "Fashion affiliate redirect failed:",
      error
    );

    return jsonError(
      "Could not process the shop request.",
      500
    );
  }
}

/**
 * POST:
 * Backward-compatible analytics endpoint.
 * Existing Fashion components can continue recording
 * clicks without changing their current workflow.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { slug } = await context.params;

    if (
      !slug ||
      slug.length > 200 ||
      slug.includes("/")
    ) {
      return jsonError("Invalid product.", 400);
    }

    const product = await findPublicFashionProduct(slug);

    if (!product) {
      return jsonError(
        "Fashion product not found.",
        404
      );
    }

    const targetUrl = getSafeAffiliateUrl(
      product.fashionAffiliateUrl
    );

    if (!targetUrl) {
      return jsonError(
        "Affiliate URL is unavailable.",
        409
      );
    }

    const { visitorId, isNew } =
      getOrCreateVisitorId(request);

    await recordFashionShopClick(
      request,
      product,
      visitorId,
      targetUrl
    );

    const response = NextResponse.json(
      {
        success: true,
        redirectUrl: targetUrl,
      },
      {
        status: 201,
        headers: NO_CACHE_HEADERS,
      }
    );

    return attachVisitorCookie(
      response,
      visitorId,
      isNew
    );
  } catch (error) {
    console.error(
      "Fashion shop click tracking failed:",
      error
    );

    return jsonError(
      "Could not record shop click.",
      500
    );
  }
}
