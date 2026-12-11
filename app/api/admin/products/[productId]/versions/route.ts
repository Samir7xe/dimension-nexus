import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import {
  uploadStorageFile,
  createSignedStorageUrl,
  deleteStorageFile,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-apks";
const MAX_APK_SIZE = 200 * 1024 * 1024;
const SIGNED_URL_EXPIRY = 60 * 60;

type RouteContext = {
  params: Promise<{ productId: string }>;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

async function isAdmin() {
  return (await getAdminSession()) !== null;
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

  if (
    !Number.isSafeInteger(number) ||
    number <= 0
  ) {
    return null;
  }

  return number;
}

function optionalPositiveInteger(value: unknown): number | null {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  return positiveInteger(value);
}

function text(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function serializeVersion<T extends {
  fileSize: bigint | null;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}>(version: T) {
  return {
    ...version,
    fileSize: version.fileSize?.toString() ?? null,
    createdAt: version.createdAt.toISOString(),
    updatedAt: version.updatedAt.toISOString(),
    publishedAt: version.publishedAt?.toISOString() ?? null,
  };
}

/**
 * GET
 * Returns APK version history with temporary download URLs.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

  if (!productId) {
    return jsonError("Product ID is required.");
  }

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        type: true,
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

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
          downloadUrl = await createSignedStorageUrl(
            BUCKET,
            version.storageKey,
            SIGNED_URL_EXPIRY
          );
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

    return NextResponse.json({
      success: true,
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
 * Uploads a new APK version.
 *
 * multipart/form-data:
 * productId, versionName, versionCode, packageName,
 * file, releaseNotes, minSupportedVersionCode,
 * forceUpdate, status
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

  if (!productId) {
    return jsonError("Product ID is required.");
  }

  let uploadedStorageKey: string | null = null;

  try {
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

    const requestedStatus = text(
      formData.get("status"),
      20
    ) || "draft";

    const file = formData.get("file");

    if (
      !versionName ||
      !versionCode ||
      !packageName
    ) {
      return jsonError(
        "Version Name, Version Code এবং Package Name প্রয়োজন।"
      );
    }

    if (
      !/^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/.test(packageName)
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
      return jsonError("শুধুমাত্র .apk ফাইল অনুমোদিত।");
    }

    const header = new Uint8Array(
      await file.slice(0, 4).arrayBuffer()
    );

    // APK files use the ZIP container format.
    if (
      header.length < 4 ||
      header[0] !== 0x50 ||
      header[1] !== 0x4b
    ) {
      return jsonError(
        "ফাইলটি সঠিক APK/ZIP ফরম্যাটের নয়।"
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        type: true,
        packageName: true,
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    if (product.type !== "ANDROID_APK") {
      return jsonError(
        "APK Version Management শুধু Android APK Product-এর জন্য।"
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

    const duplicate = await prisma.productApkVersion.findUnique({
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
      file.type === "application/vnd.android.package-archive"
        ? file.type
        : "application/vnd.android.package-archive";

    await uploadStorageFile(file, {
      bucket: BUCKET,
      storageKey,
      contentType,
      upsert: false,
    });

    uploadedStorageKey = storageKey;

    const version = await prisma.$transaction(async (tx) => {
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

      const created = await tx.productApkVersion.create({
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

      return created;
    });

    uploadedStorageKey = null;

    return NextResponse.json(
      {
        success: true,
        message:
          requestedStatus === "published"
            ? "APK Version successfully published."
            : "APK Version saved as draft.",
        version: serializeVersion(version),
      },
      { status: 201 }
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
 * Updates release notes, force update and publishing status.
 * Can also select a published version as the latest version.
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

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
  const hasForceUpdate = Object.hasOwn(data, "forceUpdate");
  const hasReleaseNotes = Object.hasOwn(data, "releaseNotes");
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
    return jsonError("No valid update fields provided.");
  }

  const status = hasStatus
    ? text(data.status, 20)
    : undefined;

  if (
    status !== undefined &&
    !["draft", "published", "archived"].includes(status)
  ) {
    return jsonError("Invalid version status.");
  }

  if (
    hasLatest &&
    typeof data.isLatest !== "boolean"
  ) {
    return jsonError("isLatest must be true or false.");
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
    ? optionalPositiveInteger(data.minSupportedVersionCode)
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
    const existing = await prisma.productApkVersion.findFirst({
      where: {
        id: versionId,
        productId,
      },
    });

    if (!existing) {
      return jsonError("APK Version not found.", 404);
    }

    const nextStatus = status ?? existing.status;
    const nextIsLatest =
      hasLatest
        ? data.isLatest === true
        : status === "published"
          ? true
          : status === "draft" || status === "archived"
            ? false
            : existing.isLatest;

    if (nextIsLatest && nextStatus !== "published") {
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

    const updated = await prisma.$transaction(async (tx) => {
      if (nextIsLatest) {
        await tx.productApkVersion.updateMany({
          where: {
            productId,
            isLatest: true,
            NOT: { id: versionId },
          },
          data: { isLatest: false },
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
                    ? existing.publishedAt || new Date()
                    : null,
              }
            : {}),
          ...(hasLatest
            ? { isLatest: nextIsLatest }
            : status !== undefined
              ? { isLatest: nextIsLatest }
              : {}),
          ...(hasForceUpdate
            ? { forceUpdate: data.forceUpdate as boolean }
            : {}),
          ...(hasReleaseNotes
            ? {
                releaseNotes: text(
                  data.releaseNotes,
                  10000
                ) || null,
              }
            : {}),
          ...(hasMinimum
            ? { minSupportedVersionCode: minimum }
            : {}),
        },
      });
    });

    return NextResponse.json({
      success: true,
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
 * Deletes draft or archived versions only.
 * Published versions must be unpublished before deletion.
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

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
    const existing = await prisma.productApkVersion.findFirst({
      where: {
        id: versionId,
        productId,
      },
    });

    if (!existing) {
      return jsonError("APK Version not found.", 404);
    }

    if (existing.status === "published" || existing.isLatest) {
      return jsonError(
        "Published অথবা Latest Version সরাসরি Delete করা যাবে না। আগে অন্য Version Publish করুন অথবা Version-টি Archive করুন।",
        409
      );
    }

    await prisma.productApkVersion.delete({
      where: { id: versionId },
    });

    try {
      await deleteStorageFile(
        BUCKET,
        existing.storageKey
      );
    } catch (storageError) {
      console.error(
        "APK storage cleanup failed:",
        storageError
      );
    }

    return NextResponse.json({
      success: true,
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
  
