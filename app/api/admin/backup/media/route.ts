
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import {
  exportMediaObject,
  restoreMediaObject,
  MAX_BACKUP_MEDIA_FILES,
  MAX_BACKUP_MEDIA_FILE_SIZE,
  type BackupMediaMetadata,
  type BackupMediaObject,
  type BackupMediaProvider,
} from "@/lib/backup-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const APPLICATION = "Dimension Nexus";
const FORMAT_VERSION = 1;
const MAX_TOTAL_BACKUP_BYTES = 40 * 1024 * 1024;
const MAX_REQUEST_BYTES = 42 * 1024 * 1024;

type JsonRecord = Record<string, unknown>;

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

function jsonSuccess(data: JsonRecord) {
  return NextResponse.json(
    { success: true, ...data },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

function isRecord(value: unknown): value is JsonRecord {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function getProvider(storageKey: string): BackupMediaProvider | null {
  if (
    /^image\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i.test(
      storageKey
    )
  ) {
    return "supabase";
  }

  if (
    /^products\/media\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i.test(
      storageKey
    )
  ) {
    return "r2";
  }

  return null;
}

function getSafeFileName(value: string): string {
  return (
    value
      .split(/[\\/]/)
      .pop()
      ?.replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/^\.+/, "")
      .slice(0, 120) || "image"
  );
}

function getChecksum(value: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}

async function exportMediaBackup() {
  const mediaRecords = await prisma.mediaAsset.findMany({
    where: {
      mediaType: "IMAGE",
      storageKey: { not: null },
      fileSize: { not: null },
    },
    select: {
      id: true,
      fileName: true,
      storageKey: true,
      mimeType: true,
      fileSize: true,
    },
    orderBy: {
      createdAt: "asc",
    },
    take: MAX_BACKUP_MEDIA_FILES + 1,
  });

  if (mediaRecords.length > MAX_BACKUP_MEDIA_FILES) {
    return jsonError(
      `একবারে সর্বোচ্চ ${MAX_BACKUP_MEDIA_FILES}টি Image Backup করা যাবে।`,
      413
    );
  }

  const files: BackupMediaObject[] = [];
  let totalBytes = 0;

  for (const record of mediaRecords) {
    if (!record.storageKey || !record.fileSize || !record.mimeType) {
      continue;
    }

    const provider = getProvider(record.storageKey);

    if (!provider) {
      continue;
    }

    const size = Number(record.fileSize);

    if (
      !Number.isSafeInteger(size) ||
      size <= 0 ||
      size > MAX_BACKUP_MEDIA_FILE_SIZE
    ) {
      throw new Error(
        `Invalid media size for library item ${record.id}.`
      );
    }

    if (totalBytes + size > MAX_TOTAL_BACKUP_BYTES) {
      return jsonError(
        "Media Backup-এর মোট Size 40 MB ছাড়িয়েছে। ছোট ছোট অংশে Backup করতে হবে।",
        413
      );
    }

    const metadata: BackupMediaMetadata = {
      storageKey: record.storageKey,
      provider,
      contentType: record.mimeType,
      fileName: getSafeFileName(record.fileName),
      size,
    };

    const file = await exportMediaObject(metadata);

    totalBytes += file.size;
    files.push(file);
  }

  const exportedAt = new Date().toISOString();

  const backup = {
    application: APPLICATION,
    backupType: "MEDIA",
    formatVersion: FORMAT_VERSION,
    exportedAt,
    fileCount: files.length,
    totalBytes,
    files,
  };

  const checksum = getChecksum(backup);

  const payload = {
    ...backup,
    checksum,
  };

  const fileName = `dimension-nexus-media-${exportedAt
    .replace(/[:.]/g, "-")}.json`;

  return new NextResponse(JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": String(
        new TextEncoder().encode(JSON.stringify(payload)).byteLength
      ),
      "Cache-Control": "private, no-store",
      "X-Backup-Checksum": checksum,
    },
  });
}

async function restoreMediaBackup(body: JsonRecord) {
  if (
    body.application !== APPLICATION ||
    body.backupType !== "MEDIA" ||
    body.formatVersion !== FORMAT_VERSION ||
    !Array.isArray(body.files)
  ) {
    return jsonError("Media Backup ফাইলের Format সঠিক নয়।");
  }

  if (
    body.files.length > MAX_BACKUP_MEDIA_FILES ||
    !Number.isSafeInteger(body.totalBytes) ||
    Number(body.totalBytes) < 0 ||
    Number(body.totalBytes) > MAX_TOTAL_BACKUP_BYTES
  ) {
    return jsonError("Media Backup-এর সীমা অতিক্রম করেছে।", 413);
  }

  const checksum = body.checksum;

  if (
    typeof checksum !== "string" ||
    !/^[a-f0-9]{64}$/i.test(checksum)
  ) {
    return jsonError("Backup Checksum পাওয়া যায়নি।");
  }

  const backupWithoutChecksum = {
    application: body.application,
    backupType: body.backupType,
    formatVersion: body.formatVersion,
    exportedAt: body.exportedAt,
    fileCount: body.fileCount,
    totalBytes: body.totalBytes,
    files: body.files,
  };

  const calculatedChecksum = getChecksum(backupWithoutChecksum);

  if (calculatedChecksum !== checksum) {
    return jsonError(
      "Backup Checksum মেলেনি। ফাইলটি পরিবর্তিত বা ক্ষতিগ্রস্ত হতে পারে।",
      400
    );
  }

  if (
    body.fileCount !== body.files.length ||
    !Number.isSafeInteger(body.fileCount)
  ) {
    return jsonError("Backup File Count সঠিক নয়।");
  }

  const files = body.files as unknown[];

  const seenKeys = new Set<string>();
  const validatedFiles: BackupMediaObject[] = [];
  let calculatedTotalBytes = 0;

  for (const input of files) {
    if (!isRecord(input)) {
      return jsonError("Backup-এ Invalid Media Record পাওয়া গেছে।");
    }

    const storageKey =
      typeof input.storageKey === "string"
        ? input.storageKey
        : "";

    const provider = getProvider(storageKey);

    if (
      !provider ||
      input.provider !== provider ||
      typeof input.contentType !== "string" ||
      typeof input.fileName !== "string" ||
      typeof input.data !== "string" ||
      !Number.isSafeInteger(input.size) ||
      Number(input.size) <= 0 ||
      Number(input.size) > MAX_BACKUP_MEDIA_FILE_SIZE
    ) {
      return jsonError("Backup-এর একটি Image Record সঠিক নয়।");
    }

    if (seenKeys.has(storageKey)) {
      return jsonError("Backup-এ Duplicate Storage Key পাওয়া গেছে।");
    }

    seenKeys.add(storageKey);

    calculatedTotalBytes += Number(input.size);

    if (calculatedTotalBytes > MAX_TOTAL_BACKUP_BYTES) {
      return jsonError("Media Backup-এর মোট Size 40 MB ছাড়িয়েছে।", 413);
    }

    validatedFiles.push({
      storageKey,
      provider,
      contentType: input.contentType,
      fileName: input.fileName,
      size: Number(input.size),
      data: input.data,
    });
  }

  if (calculatedTotalBytes !== body.totalBytes) {
    return jsonError("Backup-এর মোট File Size মেলেনি।");
  }

  if (validatedFiles.length === 0) {
    return jsonSuccess({
      message: "Restore করার মতো কোনো Image নেই।",
      restored: 0,
      skipped: 0,
      failed: 0,
    });
  }

  // A media file can only be restored when its metadata already
  // exists in the database. Restore the database backup first.
  const databaseMedia = await prisma.mediaAsset.findMany({
    where: {
      storageKey: {
        in: validatedFiles.map((file) => file.storageKey),
      },
      mediaType: "IMAGE",
    },
    select: {
      storageKey: true,
    },
  });

  const databaseKeys = new Set(
    databaseMedia
      .map((item) => item.storageKey)
      .filter((key): key is string => Boolean(key))
  );

  const missingKeys = validatedFiles.filter(
    (file) => !databaseKeys.has(file.storageKey)
  );

  if (missingKeys.length > 0) {
    return jsonError(
      "কিছু Image-এর Database Record পাওয়া যায়নি। আগে Database Backup Restore করুন।",
      409
    );
  }

  let restored = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const file of validatedFiles) {
    try {
      await restoreMediaObject(file);
      restored += 1;
    } catch (error) {
      failed += 1;

      errors.push(
        `${file.fileName}: ${
          error instanceof Error
            ? error.message.slice(0, 180)
            : "Unknown restore error"
        }`
      );
    }
  }

  return jsonSuccess({
    message:
      failed === 0
        ? "Media Restore সম্পন্ন হয়েছে।"
        : "Media Restore আংশিক সম্পন্ন হয়েছে।",
    restored,
    skipped: 0,
    failed,
    errors: errors.slice(0, 30),
  });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return jsonError("Unauthorized", 401);
  }

  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (
    (origin && origin !== request.nextUrl.origin) ||
    fetchSite === "cross-site"
  ) {
    return jsonError(
      "Cross-origin request is not allowed.",
      403
    );
  }

  const contentLength = Number(
    request.headers.get("content-length")
  );

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_REQUEST_BYTES
  ) {
    return jsonError("Request body is too large.", 413);
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return jsonError("Request body পড়া যায়নি।");
  }

  const rawBytes = new TextEncoder().encode(rawBody).byteLength;

  if (rawBytes > MAX_REQUEST_BYTES) {
    return jsonError("Request body is too large.", 413);
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonError("Invalid JSON body.");
  }

  if (!isRecord(body)) {
    return jsonError("Invalid request data.");
  }

  try {
    if (body.action === "export") {
      return await exportMediaBackup();
    }

    if (body.action === "restore") {
      return await restoreMediaBackup(body);
    }

    return jsonError("Unknown media backup action.");
  } catch (error) {
    console.error("Admin media backup API failed:", error);

    return jsonError(
      "Media Backup/Restore সম্পন্ন করা যায়নি। Storage configuration এবং server logs পরীক্ষা করুন।",
      500
    );
  }
}
