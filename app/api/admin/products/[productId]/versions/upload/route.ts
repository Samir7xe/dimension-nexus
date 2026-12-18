
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import {
  MAX_APK_SIZE,
  R2_MULTIPART_PART_SIZE,
  createR2MultipartUpload,
  createR2MultipartPartUrl,
  completeR2MultipartUpload,
  abortR2MultipartUpload,
  getR2ObjectInfo,
  createR2PresignedGetUrl,
  deleteR2Object,
  validateR2StorageKey,
} from "@/lib/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const APK_CONTENT_TYPE = "application/vnd.android.package-archive";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Cookie",
};

type RouteContext = {
  params: Promise<{ productId: string }>;
};

type UploadMetadata = {
  versionName: string;
  versionCode: number;
  packageName: string;
  fileName: string;
  fileSize: number;
  releaseNotes: string | null;
  minSupportedVersionCode: number | null;
  forceUpdate: boolean;
  status: "draft" | "published";
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status, headers: NO_STORE_HEADERS }
  );
}

function jsonSuccess(data: Record<string, unknown>, status = 200) {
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

function positiveInteger(value: unknown): number | null {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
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

function validateMetadata(
  body: Record<string, unknown>
): UploadMetadata | null {
  const versionName = text(body.versionName, 50);
  const versionCode = positiveInteger(body.versionCode);
  const packageName = text(body.packageName, 255);
  const fileName = safeFileName(text(body.fileName, 255));
  const fileSize = positiveInteger(body.fileSize);

  const releaseNotes = text(body.releaseNotes, 10000) || null;

  const minSupportedVersionCode =
    body.minSupportedVersionCode === undefined ||
    body.minSupportedVersionCode === null ||
    body.minSupportedVersionCode === ""
      ? null
      : positiveInteger(body.minSupportedVersionCode);

  const forceUpdate = body.forceUpdate === true;
  const status =
    body.status === "published"
      ? "published"
      : body.status === "draft"
        ? "draft"
        : null;

  if (
    !versionName ||
    !versionCode ||
    !packageName ||
    !fileSize ||
    !status
  ) {
    return null;
  }

  if (!/^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/.test(packageName)) {
    return null;
  }

  if (
    !fileName.toLowerCase().endsWith(".apk") ||
    fileSize > MAX_APK_SIZE
  ) {
    return null;
  }

  if (
    body.minSupportedVersionCode !== undefined &&
    body.minSupportedVersionCode !== null &&
    body.minSupportedVersionCode !== "" &&
    minSupportedVersionCode === null
  ) {
    return null;
  }

  if (
    minSupportedVersionCode !== null &&
    minSupportedVersionCode > versionCode
  ) {
    return null;
  }

  return {
    versionName,
    versionCode,
    packageName,
    fileName,
    fileSize,
    releaseNotes,
    minSupportedVersionCode,
    forceUpdate,
    status,
  };
}

async function getProduct(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      type: true,
      packageName: true,
    },
  });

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
        "APK Upload শুধু Android APK Product-এর জন্য।",
        409
      ),
    };
  }

  return { product, response: null };
}

async function readJson(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

function validateUploadKey(
  value: unknown,
  productId: string
): string | null {
  if (typeof value !== "string") return null;

  try {
    const key = validateR2StorageKey(value);
    const prefix = `apk/r2/${productId}/`;

    if (!key.startsWith(prefix)) return null;

    const remainder = key.slice(prefix.length);

    if (!/^\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.apk$/i.test(remainder)) {
      return null;
    }

    return key;
  } catch {
    return null;
  }
}

function validateUploadId(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 2048
  ) {
    return null;
  }

  return value;
}

function validatePartNumber(
  value: unknown,
  fileSize: number
): number | null {
  const partNumber = positiveInteger(value);
  const partCount = Math.ceil(fileSize / R2_MULTIPART_PART_SIZE);

  if (
    !partNumber ||
    partNumber > partCount ||
    partNumber > 10000
  ) {
    return null;
  }

  return partNumber;
}

async function hasDuplicateVersion(
  productId: string,
  versionCode: number
) {
  return prisma.productApkVersion.findUnique({
    where: {
      productId_versionCode: {
        productId,
        versionCode,
      },
    },
    select: { id: true },
  });
}

async function verifyApkHeader(storageKey: string) {
  const url = await createR2PresignedGetUrl(storageKey, 60);

  const response = await fetch(url, {
    method: "GET",
    headers: { Range: "bytes=0-3" },
    cache: "no-store",
  });

  if (!response.ok) return false;

  const header = new Uint8Array(await response.arrayBuffer());

  return (
    header.length >= 4 &&
    header[0] === 0x50 &&
    header[1] === 0x4b
  );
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

/**
 * Delete previous R2 APK files only after a new version has been
 * successfully published and committed to the database.
 *
 * Old version database records are deliberately retained for history.
 * Supabase storage keys are never deleted by this function.
 */
async function removePreviousR2ApkFiles(
  productId: string,
  currentStorageKey: string
) {
  const productPrefix = `apk/r2/${productId}/`;

  const previousVersions = await prisma.productApkVersion.findMany({
    where: {
      productId,
      storageKey: {
        startsWith: productPrefix,
      },
      NOT: {
        storageKey: currentStorageKey,
      },
    },
    select: {
      id: true,
      storageKey: true,
    },
  });

  const uniqueKeys = [
    ...new Set(
      previousVersions
        .map((version) => version.storageKey)
        .filter(
          (key) =>
            key.startsWith(productPrefix) &&
            key !== currentStorageKey
        )
    ),
  ];

  const failures: string[] = [];

  for (const storageKey of uniqueKeys) {
    try {
      await deleteR2Object(storageKey);
    } catch (error) {
      failures.push(storageKey);
      console.error(
        "Previous R2 APK cleanup failed:",
        storageKey,
        error
      );
    }
  }

  if (failures.length > 0) {
    console.error(
      `R2 APK cleanup incomplete for product ${productId}.`,
      failures
    );
  }
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const { productId } = await context.params;

  if (!productId || productId.length > 100) {
    return jsonError("Invalid Product ID.");
  }

  const body = await readJson(request);

  if (!body) {
    return jsonError("Invalid request data.");
  }

  const action = text(body.action, 30);

  try {
    const { product, response } = await getProduct(productId);

    if (response) return response;
    if (!product) return jsonError("Product not found.", 404);

    if (action === "initiate") {
      const metadata = validateMetadata(body);

      if (!metadata) {
        return jsonError(
          "Version information, APK file name অথবা file size সঠিক নয়। সর্বোচ্চ Size 300 MB।"
        );
      }

      if (
        product.packageName &&
        product.packageName !== metadata.packageName
      ) {
        return jsonError(
          "Package Name Product-এর Package Name-এর সঙ্গে মিলছে না।"
        );
      }

      if (
        await hasDuplicateVersion(productId, metadata.versionCode)
      ) {
        return jsonError(
          "এই Version Code ইতিমধ্যে ব্যবহার করা হয়েছে।",
          409
        );
      }

      const dateFolder = new Date().toISOString().slice(0, 10);
      const storageKey =
        `apk/r2/${productId}/${dateFolder}/${randomUUID()}.apk`;

      const upload = await createR2MultipartUpload(
        storageKey,
        APK_CONTENT_TYPE
      );

      return jsonSuccess({
        message: "Multipart upload initialized.",
        key: upload.key,
        uploadId: upload.uploadId,
        partSize: R2_MULTIPART_PART_SIZE,
        partCount: Math.ceil(
          metadata.fileSize / R2_MULTIPART_PART_SIZE
        ),
      });
    }

    if (action === "sign-part") {
      const key = validateUploadKey(body.key, productId);
      const uploadId = validateUploadId(body.uploadId);
      const fileSize = positiveInteger(body.fileSize);
      const partNumber = fileSize
        ? validatePartNumber(body.partNumber, fileSize)
        : null;

      if (
        !key ||
        !uploadId ||
        !fileSize ||
        fileSize > MAX_APK_SIZE ||
        !partNumber
      ) {
        return jsonError("Invalid multipart part request.");
      }

      const url = await createR2MultipartPartUrl(
        key,
        uploadId,
        partNumber
      );

      return jsonSuccess({ url, partNumber });
    }

    if (action === "complete") {
      const metadata = validateMetadata(body);
      const key = validateUploadKey(body.key, productId);
      const uploadId = validateUploadId(body.uploadId);
      const rawParts = body.parts;

      if (
        !metadata ||
        !key ||
        !uploadId ||
        !Array.isArray(rawParts)
      ) {
        return jsonError("Invalid upload completion request.");
      }

      const expectedPartCount = Math.ceil(
        metadata.fileSize / R2_MULTIPART_PART_SIZE
      );

      if (
        rawParts.length !== expectedPartCount ||
        rawParts.length < 1 ||
        rawParts.length > 10000
      ) {
        return jsonError(
          "Multipart part count does not match file size."
        );
      }

      if (
        product.packageName &&
        product.packageName !== metadata.packageName
      ) {
        return jsonError(
          "Package Name Product-এর Package Name-এর সঙ্গে মিলছে না।"
        );
      }

      if (
        await hasDuplicateVersion(productId, metadata.versionCode)
      ) {
        return jsonError(
          "এই Version Code ইতিমধ্যে ব্যবহার করা হয়েছে।",
          409
        );
      }

      const parts: Array<{
        partNumber: number;
        etag: string;
      }> = [];

      for (const item of rawParts) {
        if (
          !item ||
          typeof item !== "object" ||
          Array.isArray(item)
        ) {
          return jsonError("Invalid multipart part data.");
        }

        const part = item as Record<string, unknown>;

        if (
          !Number.isInteger(part.partNumber) ||
          typeof part.etag !== "string"
        ) {
          return jsonError("Invalid multipart part data.");
        }

        parts.push({
          partNumber: Number(part.partNumber),
          etag: part.etag,
        });
      }

      let completed = false;

      try {
        await completeR2MultipartUpload(key, uploadId, parts);
        completed = true;

        const objectInfo = await getR2ObjectInfo(key);

        if (
          !objectInfo ||
          objectInfo.size !== metadata.fileSize ||
          objectInfo.size > MAX_APK_SIZE ||
          objectInfo.contentType !== APK_CONTENT_TYPE
        ) {
          throw new Error("Uploaded APK verification failed.");
        }

        if (!(await verifyApkHeader(key))) {
          throw new Error(
            "Uploaded file is not a valid APK/ZIP archive."
          );
        }

        const version = await prisma.$transaction(async (tx) => {
          if (metadata.status === "published") {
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
              versionName: metadata.versionName,
              versionCode: metadata.versionCode,
              packageName: metadata.packageName,
              fileName: metadata.fileName,
              storageKey: key,
              mimeType: APK_CONTENT_TYPE,
              fileSize: BigInt(metadata.fileSize),
              releaseNotes: metadata.releaseNotes,
              minSupportedVersionCode:
                metadata.minSupportedVersionCode,
              forceUpdate: metadata.forceUpdate,
              status: metadata.status,
              isLatest: metadata.status === "published",
              publishedAt:
                metadata.status === "published"
                  ? new Date()
                  : null,
            },
          });
        });

        // Only clean up old R2 objects after the new published version
        // has been verified and committed successfully.
        if (metadata.status === "published") {
          await removePreviousR2ApkFiles(productId, key);
        }

        return jsonSuccess(
          {
            message:
              metadata.status === "published"
                ? "APK Version successfully published."
                : "APK Version saved as draft.",
            version: serializeVersion(version),
          },
          201
        );
      } catch (error) {
        if (completed) {
          try {
            // Do not remove the new file if its database record was
            // already committed. Cleanup failures must not roll back
            // a successful publish.
            const savedVersion =
              await prisma.productApkVersion.findFirst({
                where: {
                  productId,
                  storageKey: key,
                },
                select: { id: true },
              });

            if (!savedVersion) {
              await deleteR2Object(key);
            }
          } catch (cleanupError) {
            console.error(
              "R2 completed APK cleanup failed:",
              cleanupError
            );
          }
        } else {
          try {
            await abortR2MultipartUpload(key, uploadId);
          } catch (cleanupError) {
            console.error(
              "R2 multipart abort failed:",
              cleanupError
            );
          }
        }

        throw error;
      }
    }

    if (action === "abort") {
      const key = validateUploadKey(body.key, productId);
      const uploadId = validateUploadId(body.uploadId);

      if (!key || !uploadId) {
        return jsonError("Invalid multipart abort request.");
      }

      await abortR2MultipartUpload(key, uploadId);

      return jsonSuccess({
        message: "Multipart upload aborted.",
      });
    }

    return jsonError("Unknown upload action.");
  } catch (error) {
    console.error("R2 APK upload API failed:", error);

    return jsonError(
      "APK Upload সম্পন্ন করা যায়নি। Storage configuration এবং upload status পরীক্ষা করুন।",
      500
    );
  }
}
