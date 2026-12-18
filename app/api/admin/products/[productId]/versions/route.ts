
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import {
  uploadStorageFile,
  createSignedStorageUrl,
  deleteStorageFile,
} from "@/lib/supabase-storage";
import {
  createR2PresignedGetUrl,
  deleteR2Object,
} from "@/lib/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const BUCKET = "product-apks";
const MAX_APK_SIZE = 200 * 1024 * 1024;
const SIGNED_URL_EXPIRY = 60 * 60;

type RouteContext = {
  params: Promise<{ productId: string }>;
};

type VersionStatus = "draft" | "published" | "archived";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Cookie",
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status, headers: NO_STORE_HEADERS }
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

async function isAdmin() {
  return (await getAdminSession()) !== null;
}

function text(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function safeFileName(value: string) {
  return (
    value
      .split(/[\\/]/)
      .pop()
      ?.replace(/[^a-zA-Z0-9._-]/g, "-")
      .slice(0, 120) || "application.apk"
  );
}

function positiveInteger(value: unknown): number | null {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function optionalPositiveInteger(
  value: unknown
): number | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return positiveInteger(value);
}

function isVersionStatus(
  value: string
): value is VersionStatus {
  return (
    value === "draft" ||
    value === "published" ||
    value === "archived"
  );
}

function isR2StorageKey(storageKey: string) {
  return storageKey.startsWith("apk/r2/");
}

/**
 * Remove older R2 APK objects only after a new R2 version is published.
 * Keep database version rows for Admin Version History.
 * Never delete Supabase objects.
 */
async function removePreviousR2ApkFiles(
  productId: string,
  currentStorageKey: string
) {
  const prefix = `apk/r2/${productId}/`;

  const previousVersions = await prisma.productApkVersion.findMany({
    where: {
      productId,
      storageKey: {
        startsWith: prefix,
      },
      NOT: {
        storageKey: currentStorageKey,
      },
    },
    select: {
      storageKey: true,
    },
  });

  const keys = [
    ...new Set(
      previousVersions
        .map((version) => version.storageKey)
        .filter(
          (key) =>
            key.startsWith(prefix) &&
            key !== currentStorageKey
        )
    ),
  ];

  for (const key of keys) {
    try {
      await deleteR2Object(key);
    } catch (error) {
      console.error(
        "Previous R2 APK cleanup failed:",
        key,
        error
      );
    }
  }
}

function serializeVersion<
  T extends {
    fileSize: bigint | null;
    createdAt: Date;
    updatedAt: Date;
    publishedAt: Date | null;
  }
>(version: T) {
  return {
    ...version,
    fileSize: version.fileSize?.toString() ?? null,
    createdAt: version.createdAt.toISOString(),
    updatedAt: version.updatedAt.toISOString(),
    publishedAt: version.publishedAt?.toISOString() ?? null,
  };
}

async function getProduct(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      type: true,
      packageName: true,
    },
  });
}

async function validateProductId(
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

async function requireApkProduct(productId: string) {
  const product = await getProduct(productId);

  if (!product) {
    return {
      product: null,
      response: jsonError("Product not found.", 404),
    };
  }

  if (product.type !== "ANDROID_APK") {
    return {
      product: null,
      response: jsonError(
        "APK Version Management শুধু Android APK Product-এর জন্য।",
        409
      ),
    };
  }

  return {
    product,
    response: null,
  };
}

/**
 * GET
 * Admin APK version history.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await validateProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  try {
    const { product, response } =
      await requireApkProduct(productId);

    if (response) return response;

    const versions = await prisma.productApkVersion.findMany({
      where: { productId },
      orderBy: [
        { isLatest: "desc" },
        { versionCode: "desc" },
        { createdAt: "desc" },
      ],
    });

    const result = await Promise.all(
      versions.map(async (version) => {
        let downloadUrl: string | null = null;

        try {
          if (isR2StorageKey(version.storageKey)) {
            downloadUrl = await createR2PresignedGetUrl(
              version.storageKey,
              SIGNED_URL_EXPIRY
            );
          } else {
            downloadUrl = await createSignedStorageUrl(
              BUCKET,
              version.storageKey,
              SIGNED_URL_EXPIRY
            );
          }
        } catch (error) {
          console.error(
            "APK signed URL creation failed:",
            version.id,
            error
          );
        }

        return {
          ...serializeVersion(version),
          downloadUrl,
        };
      })
    );

    return jsonSuccess({
      product,
      versions: result,
    });
  } catch (error) {
    console.error("APK version history failed:", error);

    return jsonError(
      "Could not load APK version history.",
      500
    );
  }
}

/**
 * POST
 * Legacy Supabase upload.
 * Kept for compatibility with existing uploads.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await validateProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  let uploadedStorageKey: string | null = null;

  try {
    const { product, response } =
      await requireApkProduct(productId);

    if (response) return response;

    const formData = await request.formData();

    const formProductId = text(
      formData.get("productId"),
      100
    );

    if (formProductId && formProductId !== productId) {
      return jsonError("Product ID mismatch.");
    }

    const versionName = text(
      formData.get("versionName"),
      50
    );

    const versionCode = positiveInteger(
      formData.get("versionCode")
    );

    const packageName = text(
      formData.get("packageName"),
      255
    );

    const releaseNotes = text(
      formData.get("releaseNotes"),
      10000
    );

    const minSupportedVersionCode =
      optionalPositiveInteger(
        formData.get("minSupportedVersionCode")
      );

    const forceUpdate =
      formData.get("forceUpdate") === "true";

    const requestedStatus =
      text(formData.get("status"), 20) || "draft";

    const file = formData.get("file");

    if (!versionName || !versionCode || !packageName) {
      return jsonError(
        "Version Name, Version Code এবং Package Name প্রয়োজন।"
      );
    }

    if (
      !/^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/.test(
        packageName
      )
    ) {
      return jsonError("Package Name সঠিক নয়।");
    }

    if (
      minSupportedVersionCode !== null &&
      minSupportedVersionCode > versionCode
    ) {
      return jsonError(
        "Minimum supported version code বর্তমান Version Code-এর চেয়ে বেশি হতে পারবে না।"
      );
    }

    if (
      requestedStatus !== "draft" &&
      requestedStatus !== "published"
    ) {
      return jsonError(
        "Status অবশ্যই draft অথবা published হতে হবে।"
      );
    }

    if (
      !(file instanceof File) ||
      file.size <= 0 ||
      file.size > MAX_APK_SIZE
    ) {
      return jsonError(
        "সঠিক APK ফাইল দিন। সর্বোচ্চ ফাইল Size 200 MB।"
      );
    }

    const fileName = safeFileName(file.name);

    if (!fileName.toLowerCase().endsWith(".apk")) {
      return jsonError(
        "শুধুমাত্র .apk ফাইল অনুমোদিত।"
      );
    }

    const header = new Uint8Array(
      await file.slice(0, 4).arrayBuffer()
    );

    if (
      header.length < 4 ||
      header[0] !== 0x50 ||
      header[1] !== 0x4b
    ) {
      return jsonError(
        "ফাইলটি সঠিক APK/ZIP ফরম্যাটের নয়।"
      );
    }

    if (
      product.packageName &&
      product.packageName !== packageName
    ) {
      return jsonError(
        "Package Name Product-এর Package Name-এর সঙ্গে মিলছে না।"
      );
    }

    const duplicate =
      await prisma.productApkVersion.findUnique({
        where: {
          productId_versionCode: {
            productId,
            versionCode,
          },
        },
        select: { id: true },
      });

    if (duplicate) {
      return jsonError(
        "এই Version Code ইতিমধ্যে ব্যবহার করা হয়েছে।",
        409
      );
    }

    const dateFolder = new Date()
      .toISOString()
      .slice(0, 10);

    const storageKey =
      `apk/${dateFolder}/${randomUUID()}.apk`;

    const contentType =
      "application/vnd.android.package-archive";

    await uploadStorageFile(file, {
      bucket: BUCKET,
      storageKey,
      contentType,
      upsert: false,
    });

    uploadedStorageKey = storageKey;

    const version = await prisma.$transaction(
      async (tx) => {
        if (requestedStatus === "published") {
          await tx.productApkVersion.updateMany({
            where: {
              productId,
              isLatest: true,
            },
            data: {
              isLatest: false,
            },
          });
        }

        return tx.productApkVersion.create({
          data: {
            productId,
            versionName,
            versionCode,
            packageName,
            fileName,
            storageKey,
            mimeType: contentType,
            fileSize: BigInt(file.size),
            releaseNotes: releaseNotes || null,
            minSupportedVersionCode,
            forceUpdate,
            status: requestedStatus,
            isLatest: requestedStatus === "published",
            publishedAt:
              requestedStatus === "published"
                ? new Date()
                : null,
          },
        });
      }
    );

    uploadedStorageKey = null;

    return jsonSuccess(
      {
        message:
          requestedStatus === "published"
            ? "APK Version successfully published."
            : "APK Version saved as draft.",
        version: serializeVersion(version),
      },
      201
    );
  } catch (error) {
    console.error("APK version upload failed:", error);

    if (uploadedStorageKey) {
      try {
        await deleteStorageFile(
          BUCKET,
          uploadedStorageKey
        );
      } catch (cleanupError) {
        console.error(
          "APK upload cleanup failed:",
          cleanupError
        );
      }
    }

    return jsonError(
      "APK Version upload করা যায়নি। Storage, Database এবং file configuration পরীক্ষা করুন।",
      500
    );
  }
}

/**
 * PATCH
 * Update version status and publishing settings.
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await validateProductId(context);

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

  const hasStatus = Object.hasOwn(data, "status");
  const hasLatest = Object.hasOwn(data, "isLatest");
  const hasForceUpdate = Object.hasOwn(
    data,
    "forceUpdate"
  );
  const hasReleaseNotes = Object.hasOwn(
    data,
    "releaseNotes"
  );
  const hasMinimum = Object.hasOwn(
    data,
    "minSupportedVersionCode"
  );

  if (
    !hasStatus &&
    !hasLatest &&
    !hasForceUpdate &&
    !hasReleaseNotes &&
    !hasMinimum
  ) {
    return jsonError(
      "No valid update fields provided."
    );
  }

  const rawStatus = hasStatus
    ? text(data.status, 20)
    : undefined;

  if (
    rawStatus !== undefined &&
    !isVersionStatus(rawStatus)
  ) {
    return jsonError("Invalid version status.");
  }

  const status: VersionStatus | undefined =
    rawStatus;

  if (
    hasLatest &&
    typeof data.isLatest !== "boolean"
  ) {
    return jsonError(
      "isLatest must be true or false."
    );
  }

  if (
    hasForceUpdate &&
    typeof data.forceUpdate !== "boolean"
  ) {
    return jsonError(
      "forceUpdate must be true or false."
    );
  }

  const minimum = hasMinimum
    ? optionalPositiveInteger(
        data.minSupportedVersionCode
      )
    : undefined;

  if (
    hasMinimum &&
    data.minSupportedVersionCode !== null &&
    data.minSupportedVersionCode !== "" &&
    minimum === null
  ) {
    return jsonError(
      "Minimum supported version code is invalid."
    );
  }

  try {
    const { response } =
      await requireApkProduct(productId);

    if (response) return response;

    const existing =
      await prisma.productApkVersion.findFirst({
        where: {
          id: versionId,
          productId,
        },
      });

    if (!existing) {
      return jsonError(
        "APK Version not found.",
        404
      );
    }

    const nextStatus = status ?? existing.status;

    const nextIsLatest = hasLatest
      ? data.isLatest === true
      : status === "published"
        ? true
        : status === "draft" ||
            status === "archived"
          ? false
          : existing.isLatest;

    if (
      nextIsLatest &&
      nextStatus !== "published"
    ) {
      return jsonError(
        "শুধুমাত্র Published Version-কে Latest করা যাবে।"
      );
    }

    const nextMinimum =
      minimum === undefined
        ? existing.minSupportedVersionCode
        : minimum;

    if (
      nextMinimum !== null &&
      nextMinimum > existing.versionCode
    ) {
      return jsonError(
        "Minimum supported version code বর্তমান Version Code-এর চেয়ে বেশি হতে পারবে না।"
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        if (nextIsLatest) {
          await tx.productApkVersion.updateMany({
            where: {
              productId,
              isLatest: true,
              NOT: { id: versionId },
            },
            data: {
              isLatest: false,
            },
          });
        }

        return tx.productApkVersion.update({
          where: { id: versionId },
          data: {
            ...(status !== undefined
              ? {
                  status,
                  publishedAt:
                    status === "published"
                      ? existing.publishedAt ||
                        new Date()
                      : null,
                }
              : {}),
            ...(hasLatest || status !== undefined
              ? { isLatest: nextIsLatest }
              : {}),
            ...(hasForceUpdate
              ? {
                  forceUpdate:
                    data.forceUpdate as boolean,
                }
              : {}),
            ...(hasReleaseNotes
              ? {
                  releaseNotes:
                    text(data.releaseNotes, 10000) ||
                    null,
                }
              : {}),
            ...(hasMinimum
              ? {
                  minSupportedVersionCode: minimum,
                }
              : {}),
          },
        });
      }
    );

    // Draft থেকে R2 version Published হলে পুরোনো R2 APK মুছবে।
    // Database history এবং Supabase files অক্ষত থাকবে।
    if (
      updated.status === "published" &&
      isR2StorageKey(updated.storageKey)
    ) {
      await removePreviousR2ApkFiles(
        productId,
        updated.storageKey
      );
    }

    return jsonSuccess({
      message: "APK Version updated successfully.",
      version: serializeVersion(updated),
    });
  } catch (error) {
    console.error("APK version update failed:", error);

    return jsonError(
      "APK Version update করা যায়নি।",
      500
    );
  }
}

/**
 * DELETE
 * Delete draft or archived versions only.
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const productId = await validateProductId(context);

  if (!productId) {
    return jsonError("Invalid Product ID.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const versionId =
    body &&
    typeof body === "object" &&
    !Array.isArray(body)
      ? text(
          (body as Record<string, unknown>).versionId,
          100
        )
      : "";

  if (!versionId) {
    return jsonError("Version ID is required.");
  }

  try {
    const { response } =
      await requireApkProduct(productId);

    if (response) return response;

    const existing =
      await prisma.productApkVersion.findFirst({
        where: {
          id: versionId,
          productId,
        },
      });

    if (!existing) {
      return jsonError(
        "APK Version not found.",
        404
      );
    }

    if (
      existing.status === "published" ||
      existing.isLatest
    ) {
      return jsonError(
        "Published অথবা Latest Version সরাসরি Delete করা যাবে না। আগে অন্য Version Publish করুন অথবা Version-টি Archive করুন।",
        409
      );
    }

    await prisma.productApkVersion.delete({
      where: { id: versionId },
    });

    try {
      if (isR2StorageKey(existing.storageKey)) {
        await deleteR2Object(existing.storageKey);
      } else {
        await deleteStorageFile(
          BUCKET,
          existing.storageKey
        );
      }
    } catch (storageError) {
      console.error(
        "APK storage cleanup failed:",
        storageError
      );
    }

    return jsonSuccess({
      message: "APK Version deleted successfully.",
      versionId,
    });
  } catch (error) {
    console.error("APK version deletion failed:", error);

    return jsonError(
      "APK Version delete করা যায়নি।",
      500
    );
  }
}
