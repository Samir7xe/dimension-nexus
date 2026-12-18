/**
 * DIMENSION NEXUS
 * Cloudflare R2 server-side storage helper.
 *
 * New uploads use this helper. Existing Supabase objects remain readable
 * through lib/supabase-storage.ts until their callers are migrated.
 * Never expose R2 credentials or this module to browser code.
 */

import "server-only";

import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
  type CompletedPart,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const MAX_APK_SIZE = 300 * 1024 * 1024;
export const R2_MULTIPART_PART_SIZE = 10 * 1024 * 1024;
export const R2_MULTIPART_MIN_PART_SIZE = 5 * 1024 * 1024;
export const R2_PRESIGNED_URL_TTL = 10 * 60;
export const R2_MULTIPART_PART_URL_TTL = 15 * 60;

const ALLOWED_PREFIXES = ["apk", "fashion", "products"] as const;
const MAX_MULTIPART_PARTS = 10_000;

export type R2UploadPrefix = (typeof ALLOWED_PREFIXES)[number];

export type R2ObjectInfo = {
  key: string;
  size: number;
  contentType: string;
  etag?: string;
};

let cachedClient: S3Client | null = null;

function getR2Config() {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
  const bucket = process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Cloudflare R2 is not configured. Set CLOUDFLARE_R2_ACCOUNT_ID, CLOUDFLARE_R2_ACCESS_KEY_ID, CLOUDFLARE_R2_SECRET_ACCESS_KEY, and CLOUDFLARE_R2_BUCKET_NAME."
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucket };
}

function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;

  const config = getR2Config();

  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  return cachedClient;
}

export function validateR2StorageKey(storageKey: string): string {
  const key = storageKey.replace(/^\/+/, "");

  if (
    !key ||
    key.length > 1024 ||
    key.includes("\\") ||
    key.split("/").some(
      (part) => !part || part === "." || part === ".."
    )
  ) {
    throw new Error("Invalid R2 storage key.");
  }

  const prefix = key.split("/", 1)[0];

  if (!ALLOWED_PREFIXES.includes(prefix as R2UploadPrefix)) {
    throw new Error("R2 storage key must use an approved folder prefix.");
  }

  return key;
}

function validateContentType(contentType: string): string {
  const value = contentType.trim();

  if (
    !value ||
    value.length > 160 ||
    !/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+(?:\s*;\s*[a-zA-Z0-9!#$&^_.+-]+=[a-zA-Z0-9!#$&^_.+-]+)*$/.test(value)
  ) {
    throw new Error("Invalid content type.");
  }

  return value;
}

function getBucket(): string {
  return getR2Config().bucket;
}

/**
 * Create a short-lived URL for direct browser-to-R2 upload.
 * The browser must send the same Content-Type used when signing.
 */
export async function createR2PresignedPutUrl(
  storageKey: string,
  contentType: string,
  expiresIn = R2_PRESIGNED_URL_TTL
): Promise<string> {
  const key = validateR2StorageKey(storageKey);
  const type = validateContentType(contentType);

  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 3600) {
    throw new Error("R2 upload URL expiry must be between 1 and 3600 seconds.");
  }

  const command = new PutObjectCommand({
    Bucket: getBucket(),
    Key: key,
    ContentType: type,
  });

  return getSignedUrl(getR2Client(), command, { expiresIn });
}

/** Start a multipart upload for large files such as APKs. */
export async function createR2MultipartUpload(
  storageKey: string,
  contentType: string
): Promise<{ key: string; uploadId: string }> {
  const key = validateR2StorageKey(storageKey);
  const type = validateContentType(contentType);

  const result = await getR2Client().send(
    new CreateMultipartUploadCommand({
      Bucket: getBucket(),
      Key: key,
      ContentType: type,
    })
  );

  if (!result.UploadId) {
    throw new Error("R2 did not return a multipart upload ID.");
  }

  return { key, uploadId: result.UploadId };
}

/** Create a short-lived URL for one multipart part. */
export async function createR2MultipartPartUrl(
  storageKey: string,
  uploadId: string,
  partNumber: number,
  expiresIn = R2_MULTIPART_PART_URL_TTL
): Promise<string> {
  const key = validateR2StorageKey(storageKey);

  if (!uploadId || uploadId.length > 2048) {
    throw new Error("Invalid R2 multipart upload ID.");
  }

  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > MAX_MULTIPART_PARTS
  ) {
    throw new Error("Invalid R2 multipart part number.");
  }

  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 3600) {
    throw new Error("R2 part URL expiry must be between 1 and 3600 seconds.");
  }

  const command = new UploadPartCommand({
    Bucket: getBucket(),
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });

  return getSignedUrl(getR2Client(), command, { expiresIn });
}

/** Complete a multipart upload using the ETags returned by R2. */
export async function completeR2MultipartUpload(
  storageKey: string,
  uploadId: string,
  parts: Array<{ partNumber: number; etag: string }>
): Promise<{ key: string; etag?: string }> {
  const key = validateR2StorageKey(storageKey);

  if (!uploadId || uploadId.length > 2048) {
    throw new Error("Invalid R2 multipart upload ID.");
  }

  if (
    !Array.isArray(parts) ||
    parts.length < 1 ||
    parts.length > MAX_MULTIPART_PARTS
  ) {
    throw new Error("Invalid R2 multipart parts list.");
  }

  const seen = new Set<number>();

  const completedParts: CompletedPart[] = parts
    .map((part) => {
      if (
        !Number.isInteger(part.partNumber) ||
        part.partNumber < 1 ||
        part.partNumber > MAX_MULTIPART_PARTS ||
        seen.has(part.partNumber) ||
        typeof part.etag !== "string" ||
        !part.etag.trim() ||
        part.etag.length > 256
      ) {
        throw new Error("Invalid or duplicate R2 multipart part.");
      }

      seen.add(part.partNumber);

      return {
        PartNumber: part.partNumber,
        ETag: part.etag,
      };
    })
    .sort((a, b) => (a.PartNumber ?? 0) - (b.PartNumber ?? 0));

  completedParts.forEach((part, index) => {
    if (part.PartNumber !== index + 1) {
      throw new Error("R2 multipart parts must be consecutive from part 1.");
    }
  });

  const result = await getR2Client().send(
    new CompleteMultipartUploadCommand({
      Bucket: getBucket(),
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: completedParts,
      },
    })
  );

  return {
    key,
    etag: result.ETag,
  };
}

/** Abort an incomplete multipart upload. */
export async function abortR2MultipartUpload(
  storageKey: string,
  uploadId: string
): Promise<void> {
  const key = validateR2StorageKey(storageKey);

  if (!uploadId || uploadId.length > 2048) {
    throw new Error("Invalid R2 multipart upload ID.");
  }

  await getR2Client().send(
    new AbortMultipartUploadCommand({
      Bucket: getBucket(),
      Key: key,
      UploadId: uploadId,
    })
  );
}

/** Check an uploaded object before recording it as complete. */
export async function getR2ObjectInfo(
  storageKey: string
): Promise<R2ObjectInfo | null> {
  const key = validateR2StorageKey(storageKey);

  try {
    const result = await getR2Client().send(
      new HeadObjectCommand({
        Bucket: getBucket(),
        Key: key,
      })
    );

    return {
      key,
      size: result.ContentLength ?? 0,
      contentType: result.ContentType ?? "application/octet-stream",
      etag: result.ETag,
    };
  } catch (error) {
    const status = (
      error as { $metadata?: { httpStatusCode?: number } }
    ).$metadata?.httpStatusCode;

    if (
      status === 404 ||
      (error as { name?: string }).name === "NotFound"
    ) {
      return null;
    }

    throw error;
  }
}

/** Create a temporary URL to read a private R2 object. */
export async function createR2PresignedGetUrl(
  storageKey: string,
  expiresIn = 3600
): Promise<string> {
  const key = validateR2StorageKey(storageKey);

  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 604800) {
    throw new Error("R2 download URL expiry must be between 1 and 604800 seconds.");
  }

  const command = new GetObjectCommand({
    Bucket: getBucket(),
    Key: key,
  });

  return getSignedUrl(getR2Client(), command, { expiresIn });
}

/** Permanently delete an object after the caller verifies ownership. */
export async function deleteR2Object(storageKey: string): Promise<void> {
  const key = validateR2StorageKey(storageKey);

  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: getBucket(),
      Key: key,
    })
  );
}
