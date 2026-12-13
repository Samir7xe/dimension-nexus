import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PUBLISH_STATUSES = ["draft", "published", "archived"] as const;

type PublishStatus = (typeof PUBLISH_STATUSES)[number];

const ACTIONS = [
  "PUBLISH",
  "UNPUBLISH",
  "ARCHIVE",
  "HIDE",
  "SHOW",
  "VERIFY",
  "UNVERIFY",
] as const;

type Action = (typeof ACTIONS)[number];

function text(value: unknown, maxLength = 200): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function json(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

async function isAdmin(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

function unauthorized() {
  return json(
    {
      success: false,
      message: "Unauthorized",
    },
    401
  );
}

function validPublishStatus(
  value: string
): value is PublishStatus {
  return PUBLISH_STATUSES.includes(value as PublishStatus);
}

function validAction(value: string): value is Action {
  return ACTIONS.includes(value as Action);
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) {
    return unauthorized();
  }

  const params = request.nextUrl.searchParams;

  const requestedStatus = text(
    params.get("status"),
    30
  ).toLowerCase();

  const search = text(params.get("search"), 100);

  const pageValue = Number(params.get("page") || 1);
  const limitValue = Number(params.get("limit") || 20);

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? Math.min(pageValue, 100000)
      : 1;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 100)
      : 20;

  if (
    requestedStatus &&
    !validPublishStatus(requestedStatus)
  ) {
    return json(
      {
        success: false,
        message: "Invalid publishing status.",
      },
      400
    );
  }

  const status = requestedStatus
    ? (requestedStatus as PublishStatus)
    : undefined;

  const where = {
    sellerId: {
      not: null,
    },
    ...(status ? { publishStatus: status } : {}),
    ...(search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              slug: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              seller: {
                is: {
                  sellerName: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
            {
              seller: {
                is: {
                  businessName: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
            {
              seller: {
                is: {
                  email: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  try {
    const [
      products,
      total,
      draft,
      published,
      archived,
      hidden,
    ] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          seller: {
            select: {
              id: true,
              sellerName: true,
              businessName: true,
              email: true,
              status: true,
              isActive: true,
              isVerified: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          subcategory: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          logo: {
            select: {
              id: true,
              fileUrl: true,
              altText: true,
            },
          },
          mediaItems: {
            include: {
              media: true,
            },
            orderBy: {
              displayOrder: "asc",
            },
          },
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.product.count({ where }),

      prisma.product.count({
        where: {
          sellerId: { not: null },
          publishStatus: "draft",
        },
      }),

      prisma.product.count({
        where: {
          sellerId: { not: null },
          publishStatus: "published",
        },
      }),

      prisma.product.count({
        where: {
          sellerId: { not: null },
          publishStatus: "archived",
        },
      }),

      prisma.product.count({
        where: {
          sellerId: { not: null },
          isVisible: false,
        },
      }),
    ]);

    return json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        total: draft + published + archived,
        draft,
        published,
        archived,
        hidden,
      },
    });
  } catch (error) {
    console.error("Seller product oversight list failed:", error);

    return json(
      {
        success: false,
        message: "Could not load seller products.",
      },
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) {
    return unauthorized();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json(
      {
        success: false,
        message: "Invalid JSON body.",
      },
      400
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return json(
      {
        success: false,
        message: "Invalid request data.",
      },
      400
    );
  }

  const record = body as Record<string, unknown>;

  const productId = text(record.productId, 100);
  const actionValue = text(record.action, 30).toUpperCase();

  if (!productId) {
    return json(
      {
        success: false,
        message: "Product ID is required.",
      },
      400
    );
  }

  if (!validAction(actionValue)) {
    return json(
      {
        success: false,
        message: "Invalid product moderation action.",
      },
      400
    );
  }

  const action = actionValue as Action;

  try {
    const existing = await prisma.product.findFirst({
      where: {
        id: productId,
        sellerId: {
          not: null,
        },
      },
      select: {
        id: true,
        name: true,
        publishStatus: true,
        isVisible: true,
        isVerified: true,
        publishedAt: true,
        seller: {
          select: {
            id: true,
            status: true,
            isActive: true,
          },
        },
      },
    });

    if (!existing) {
      return json(
        {
          success: false,
          message: "Seller product not found.",
        },
        404
      );
    }

    if (!existing.seller) {
      return json(
        {
          success: false,
          message: "This product is not linked to a seller.",
        },
        400
      );
    }

    let updateData: {
      status?: string;
      publishStatus?: PublishStatus;
      isVisible?: boolean;
      isVerified?: boolean;
      publishedAt?: Date | null;
    };

    let message = "";

    switch (action) {
      case "PUBLISH": {
        if (
          existing.seller.status !== "APPROVED" ||
          !existing.seller.isActive
        ) {
          return json(
            {
              success: false,
              message:
                "Only products from approved and active sellers can be published.",
            },
            400
          );
        }

        updateData = {
          status: "published",
          publishStatus: "published",
          isVisible: true,
          publishedAt: existing.publishedAt || new Date(),
        };

        message = "Seller product published successfully.";
        break;
      }

      case "UNPUBLISH": {
        updateData = {
          status: "draft",
          publishStatus: "draft",
          publishedAt: null,
        };

        message = "Seller product unpublished successfully.";
        break;
      }

      case "ARCHIVE": {
        updateData = {
          status: "archived",
          publishStatus: "archived",
          publishedAt: null,
        };

        message = "Seller product archived successfully.";
        break;
      }

      case "HIDE": {
        updateData = {
          isVisible: false,
        };

        message = "Seller product hidden successfully.";
        break;
      }

      case "SHOW": {
        updateData = {
          isVisible: true,
        };

        message = "Seller product made visible successfully.";
        break;
      }

      case "VERIFY": {
        updateData = {
          isVerified: true,
        };

        message = "Seller product verified successfully.";
        break;
      }

      case "UNVERIFY": {
        updateData = {
          isVerified: false,
        };

        message = "Seller product verification removed.";
        break;
      }
    }

    const product = await prisma.product.update({
      where: {
        id: productId,
      },
      data: updateData,
      include: {
        seller: {
          select: {
            id: true,
            sellerName: true,
            businessName: true,
            status: true,
            isActive: true,
            isVerified: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return json({
      success: true,
      message,
      product,
    });
  } catch (error) {
    console.error("Seller product moderation failed:", error);

    return json(
      {
        success: false,
        message: "Could not update this seller product.",
      },
      500
    );
  }
              }
