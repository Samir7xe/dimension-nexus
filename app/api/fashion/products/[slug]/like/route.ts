
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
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

async function findPublicFashionProduct(slug: string) {
  return prisma.product.findFirst({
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
    },
  });
}

export async function GET(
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

    const { visitorId, isNew } = getOrCreateVisitorId(request);

    const product = await findPublicFashionProduct(slug);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message: "Fashion product not found.",
        },
        { status: 404 }
      );
    }

    const [count, existingLike] = await Promise.all([
      prisma.fashionProductLike.count({
        where: {
          productId: product.id,
        },
      }),

      prisma.fashionProductLike.findUnique({
        where: {
          productId_visitorId: {
            productId: product.id,
            visitorId,
          },
        },
        select: {
          id: true,
        },
      }),
    ]);

    const response = NextResponse.json(
      {
        success: true,
        count,
        liked: Boolean(existingLike),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );

    return attachVisitorCookie(response, visitorId, isNew);
  } catch (error) {
    console.error("Fashion Like GET failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load Like information.",
      },
      { status: 500 }
    );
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

    const { visitorId, isNew } = getOrCreateVisitorId(request);

    const product = await findPublicFashionProduct(slug);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message: "Fashion product not found.",
        },
        { status: 404 }
      );
    }

    let liked = false;

    try {
      await prisma.fashionProductLike.create({
        data: {
          productId: product.id,
          visitorId,
        },
      });

      liked = true;
    } catch (error) {
      if (
        !(
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        )
      ) {
        throw error;
      }
    }

    const count = await prisma.fashionProductLike.count({
      where: {
        productId: product.id,
      },
    });

    const response = NextResponse.json(
      {
        success: true,
        liked: true,
        alreadyLiked: !liked,
        count,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );

    return attachVisitorCookie(response, visitorId, isNew);
  } catch (error) {
    console.error("Fashion Like POST failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not save Like.",
      },
      { status: 500 }
    );
  }
}
