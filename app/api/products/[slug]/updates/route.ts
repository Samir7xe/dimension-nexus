
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

function getVisitorId(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const visitorId = value.trim();

  if (
    visitorId.length < 8 ||
    visitorId.length > 100 ||
    !/^[a-zA-Z0-9_-]+$/.test(visitorId)
  ) {
    return null;
  }

  return visitorId;
}

function getEmail(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") return undefined;

  const email = value.trim().toLowerCase();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return undefined;
  }

  return email;
}

async function findPublishedProduct(slug: string) {
  return prisma.product.findFirst({
    where: {
      slug,
      publishStatus: "published",
      isVisible: true,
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
      name: true,
    },
  });
}

/**
 * GET /api/products/[slug]/updates?visitorId=...
 * Checks the visitor's update subscription status.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  const visitorId = getVisitorId(
    request.nextUrl.searchParams.get("visitorId")
  );

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const subscription =
      await prisma.productUpdateSubscription.findUnique({
        where: {
          productId_visitorId: {
            productId: product.id,
            visitorId,
          },
        },
        select: {
          id: true,
          email: true,
          isActive: true,
          createdAt: true,
        },
      });

    return NextResponse.json(
      {
        success: true,
        isSubscribed: Boolean(subscription?.isActive),
        subscription: subscription
          ? {
              email: subscription.email,
              isActive: subscription.isActive,
              createdAt: subscription.createdAt,
            }
          : null,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Update subscription status failed:", error);

    return jsonError(
      "Could not load subscription status.",
      500
    );
  }
}

/**
 * POST /api/products/[slug]/updates
 * Subscribes a visitor to product update notifications.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid subscription data.", 400);
  }

  const data = body as Record<string, unknown>;
  const visitorId = getVisitorId(data.visitorId);
  const email = getEmail(data.email);

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  if (email === undefined) {
    return jsonError("Please provide a valid email address.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const subscription =
      await prisma.productUpdateSubscription.upsert({
        where: {
          productId_visitorId: {
            productId: product.id,
            visitorId,
          },
        },
        create: {
          productId: product.id,
          visitorId,
          email,
          isActive: true,
        },
        update: {
          email,
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          isActive: true,
          createdAt: true,
        },
      });

    return NextResponse.json(
      {
        success: true,
        isSubscribed: subscription.isActive,
        subscription: {
          email: subscription.email,
          createdAt: subscription.createdAt,
        },
        message: "You are subscribed to product updates.",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Product update subscription failed:", error);

    return jsonError(
      "Could not subscribe to product updates.",
      500
    );
  }
}

/**
 * DELETE /api/products/[slug]/updates
 * Unsubscribes a visitor from product update notifications.
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (!slug || slug.length > 140) {
    return jsonError("Invalid product slug.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid subscription data.", 400);
  }

  const visitorId = getVisitorId(
    (body as Record<string, unknown>).visitorId
  );

  if (!visitorId) {
    return jsonError("A valid visitor ID is required.", 400);
  }

  try {
    const product = await findPublishedProduct(slug);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    await prisma.productUpdateSubscription.updateMany({
      where: {
        productId: product.id,
        visitorId,
      },
      data: {
        isActive: false,
      },
    });

    return NextResponse.json(
      {
        success: true,
        isSubscribed: false,
        message: "You have unsubscribed from product updates.",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Product update unsubscribe failed:", error);

    return jsonError(
      "Could not unsubscribe from product updates.",
      500
    );
  }
}
