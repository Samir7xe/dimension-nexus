import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = {
  params: Promise<{ productId: string }>;
};

const MAX_DESCRIPTION_LENGTH = 2_000_000;
const MAX_NOTE_LENGTH = 2_000;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Cookie",
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

function jsonSuccess(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

function text(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

async function getProductId(
  context: RouteContext
): Promise<string | null> {
  const { productId } = await context.params;

  if (
    typeof productId !== "string" ||
    !productId.trim() ||
    productId.length > 100
  ) {
    return null;
  }

  return productId.trim();
}

async function getAuthenticatedAdmin() {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  const admin = await prisma.adminAccount.findUnique({
    where: {
      email: session.email,
    },
    select: {
      id: true,
      email: true,
      isActive: true,
    },
  });

  if (!admin || !admin.isActive) {
    return null;
  }

  return admin;
}

async function findProduct(productId: string) {
  return prisma.product.findUnique({
    where: {
      id: productId,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
  });
}

function serializeVersion<
  T extends {
    createdAt: Date;
  }
>(version: T) {
  return {
    ...version,
    createdAt: version.createdAt.toISOString(),
  };
}

function parseDescription(value: unknown): {
  success: boolean;
  description?: string | null;
} {
  if (value === null) {
    return {
      success: true,
      description: null,
    };
  }

  if (typeof value !== "string") {
    return {
      success: false,
    };
  }

  if (value.length > MAX_DESCRIPTION_LENGTH) {
    return {
      success: false,
    };
  }

  return {
    success: true,
    description: value,
  };
}

/**
 * GET
 *
 * Load a product's complete description version history.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  try {
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const versions =
      await prisma.productDescriptionVersion.findMany({
        where: {
          productId,
        },
        orderBy: [
          {
            version: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

    return jsonSuccess({
      product,
      versions: versions.map(serializeVersion),
    });
  } catch (error) {
    console.error(
      "Product description history loading failed:",
      error
    );

    return jsonError(
      "Could not load description version history.",
      500
    );
  }
}

/**
 * POST
 *
 * Save a new description version.
 *
 * JSON:
 * {
 *   "description": "<section>...</section>",
 *   "changeNote": "Updated product description"
 * }
 *
 * The current Product description and its version snapshot
 * are saved together in one database transaction.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonError("Invalid request data.");
  }

  const data = body as Record<string, unknown>;

  const parsedDescription = parseDescription(
    data.description
  );

  if (!parsedDescription.success) {
    return jsonError(
      "Description অবশ্যই সঠিক Text হতে হবে এবং সর্বোচ্চ 2 MB হতে পারবে।"
    );
  }

  const description =
    parsedDescription.description ?? null;

  const changeNote = text(
    data.changeNote,
    MAX_NOTE_LENGTH
  );

  try {
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const version = await prisma.$transaction(
      async (tx) => {
        const latest =
          await tx.productDescriptionVersion.aggregate({
            where: {
              productId,
            },
            _max: {
              version: true,
            },
          });

        const nextVersion =
          (latest._max.version ?? 0) + 1;

        const created =
          await tx.productDescriptionVersion.create({
            data: {
              productId,
              version: nextVersion,
              description,
              changeNote: changeNote || null,
              createdById: admin.id,
            },
            include: {
              createdBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          });

        await tx.product.update({
          where: {
            id: productId,
          },
          data: {
            description,
          },
        });

        await tx.activityLog.create({
          data: {
            adminId: admin.id,
            action: "CREATE",
            module: "PRODUCT_DESCRIPTION_VERSION",
            description:
              `Created description version ${nextVersion} for product ${product.name}.`,
            targetId: productId,
            metadata: {
              versionId: created.id,
              version: nextVersion,
            },
          },
        });

        return created;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return jsonSuccess(
      {
        message: "Description version saved successfully.",
        version: serializeVersion(version),
      },
      201
    );
  } catch (error) {
    console.error(
      "Product description version creation failed:",
      error
    );

    return jsonError(
      "Description version সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
      500
    );
  }
}

/**
 * PATCH
 *
 * Restore an existing description version.
 *
 * JSON:
 * {
 *   "versionId": "version_id"
 * }
 *
 * Restoring an old version creates a new history entry.
 * Existing history entries are never overwritten.
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonError("Invalid request data.");
  }

  const data = body as Record<string, unknown>;

  const versionId = text(data.versionId, 100);

  if (!versionId) {
    return jsonError("Version ID is required.");
  }

  try {
    const product = await findProduct(productId);

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const sourceVersion =
      await prisma.productDescriptionVersion.findFirst({
        where: {
          id: versionId,
          productId,
        },
        select: {
          id: true,
          version: true,
          description: true,
        },
      });

    if (!sourceVersion) {
      return jsonError(
        "Description version not found.",
        404
      );
    }

    const restoredVersion = await prisma.$transaction(
      async (tx) => {
        const latest =
          await tx.productDescriptionVersion.aggregate({
            where: {
              productId,
            },
            _max: {
              version: true,
            },
          });

        const nextVersion =
          (latest._max.version ?? 0) + 1;

        const restored =
          await tx.productDescriptionVersion.create({
            data: {
              productId,
              version: nextVersion,
              description: sourceVersion.description,
              changeNote:
                `Restored from version ${sourceVersion.version}.`,
              createdById: admin.id,
            },
            include: {
              createdBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          });

        await tx.product.update({
          where: {
            id: productId,
          },
          data: {
            description: sourceVersion.description,
          },
        });

        await tx.activityLog.create({
          data: {
            adminId: admin.id,
            action: "RESTORE",
            module: "PRODUCT_DESCRIPTION_VERSION",
            description:
              `Restored product ${product.name} description from version ${sourceVersion.version}.`,
            targetId: productId,
            metadata: {
              sourceVersionId: sourceVersion.id,
              sourceVersion: sourceVersion.version,
              restoredVersionId: restored.id,
              restoredVersion: nextVersion,
            },
          },
        });

        return restored;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return jsonSuccess({
      message:
        `Description restored successfully as version ${restoredVersion.version}.`,
      version: serializeVersion(restoredVersion),
    });
  } catch (error) {
    console.error(
      "Product description version restoration failed:",
      error
    );

    return jsonError(
      "Description version restore করা যায়নি। আবার চেষ্টা করুন।",
      500
    );
  }
  }
