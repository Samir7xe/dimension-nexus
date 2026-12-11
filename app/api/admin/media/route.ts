
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;
const SIGNED_URL_EXPIRES_IN = 60 * 60;

const ALLOWED_TYPES: Record<string, "IMAGE" | "VIDEO"> = {
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
  "image/avif": "IMAGE",
  "video/mp4": "VIDEO",
  "video/webm": "VIDEO",
  "video/quicktime": "VIDEO",
};

type JsonRecord = Record<string, unknown>;

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase Storage environment variables are missing.");
  }

  return { url, key };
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
      .slice(0, 120) || "upload"
  );
}

function encodeStoragePath(path: string) {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function isValidStorageKey(value: string) {
  return /^(image|video)\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{1,10}$/i.test(
    value
  );
}

async function supabaseRequest(
  path: string,
  method: string,
  key: string,
  body?: JsonRecord
) {
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  return fetch(path, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
}

function getErrorMessage(data: unknown) {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const key of ["message", "error", "error_description"]) {
      if (typeof record[key] === "string") {
        return record[key] as string;
      }
    }
  }

  return "Supabase Storage request failed.";
}

/**
 * Creates a signed upload URL.
 * The browser receives only the short-lived upload URL and token.
 * The service role key is never returned to the browser.
 */
async function createUploadUrl(
  url: string,
  key: string,
  data: JsonRecord
) {
  const fileName =
    typeof data.fileName === "string"
      ? safeFileName(data.fileName)
      : "";

  const mimeType =
    typeof data.mimeType === "string"
      ? data.mimeType.toLowerCase()
      : "";

  const fileSize = Number(data.fileSize);

  if (!fileName || !ALLOWED_TYPES[mimeType]) {
    return jsonError("এই ফাইলের Format অনুমোদিত নয়।");
  }

  if (
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return jsonError("প্রতিটি ফাইলের সর্বোচ্চ Size 6 MB হতে পারবে।");
  }

  const mediaType = ALLOWED_TYPES[mimeType];

  const extension = fileName.includes(".")
    ? fileName.split(".").pop()?.toLowerCase() || "bin"
    : "bin";

  const dateFolder = new Date().toISOString().slice(0, 10);

  const storageKey =
    `${mediaType.toLowerCase()}/${dateFolder}/${randomUUID()}.${extension}`;

  const endpoint =
    `${url}/storage/v1/object/upload/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

  const response = await supabaseRequest(
    endpoint,
    "POST",
    key
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !result || typeof result !== "object") {
    console.error("Supabase signed upload error:", result);

    return jsonError(
      "Upload URL তৈরি করা যায়নি। Supabase Bucket ও Storage configuration পরীক্ষা করুন।",
      502
    );
  }

  const responseData = result as Record<string, unknown>;

  const returnedUrl =
    typeof responseData.url === "string"
      ? responseData.url
      : "";

  const token =
    typeof responseData.token === "string"
      ? responseData.token
      : "";

  if (!returnedUrl || !token) {
    return jsonError(
      "Supabase থেকে সঠিক Signed Upload URL পাওয়া যায়নি।",
      502
    );
  }

  const signedUrl = returnedUrl.startsWith("http")
    ? returnedUrl
    : `${url}/storage/v1${returnedUrl}`;

  return NextResponse.json({
    success: true,
    signedUrl,
    token,
    storageKey,
    bucket: BUCKET,
    mediaType,
    mimeType,
    maxFileSize: MAX_FILE_SIZE,
  });
}

/**
 * Verifies the uploaded object and creates its Media Library record.
 * The permanent storage key is saved instead of a temporary URL.
 */
async function completeUpload(
  url: string,
  key: string,
  data: JsonRecord
) {
  const storageKey =
    typeof data.storageKey === "string"
      ? data.storageKey
      : "";

  const fileName =
    typeof data.fileName === "string"
      ? safeFileName(data.fileName)
      : "";

  const mimeType =
    typeof data.mimeType === "string"
      ? data.mimeType.toLowerCase()
      : "";

  const fileSize = Number(data.fileSize);

  const altText =
    typeof data.altText === "string"
      ? data.altText.trim().slice(0, 300)
      : "";

  if (
    !isValidStorageKey(storageKey) ||
    !fileName ||
    !ALLOWED_TYPES[mimeType] ||
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return jsonError("Media information সঠিক নয়।");
  }

  const expectedMediaType = ALLOWED_TYPES[mimeType];

  if (!storageKey.startsWith(`${expectedMediaType.toLowerCase()}/`)) {
    return jsonError("Media type এবং Storage path মেলেনি।");
  }

  const objectEndpoint =
    `${url}/storage/v1/object/${BUCKET}/${encodeStoragePath(storageKey)}`;

  const objectResponse = await supabaseRequest(
    objectEndpoint,
    "HEAD",
    key
  );

  if (!objectResponse.ok) {
    console.error(
      "Supabase object verification failed:",
      objectResponse.status
    );

    return jsonError(
      "Storage-এ Upload পাওয়া যায়নি। Upload সম্পন্ন হয়েছে কি না পরীক্ষা করুন।",
      400
    );
  }

  const storedContentType =
    objectResponse.headers.get("content-type")?.split(";")[0].trim().toLowerCase();

  const storedSize = Number(
    objectResponse.headers.get("content-length")
  );

  if (storedContentType && storedContentType !== mimeType) {
    return jsonError("Uploaded file-এর MIME type মেলেনি।", 400);
  }

  if (
    Number.isFinite(storedSize) &&
    storedSize > 0 &&
    storedSize !== fileSize
  ) {
    return jsonError("Uploaded file-এর Size মেলেনি।", 400);
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: { storageKey },
    select: { id: true },
  });

  if (existing) {
    return jsonError("এই Media ইতিমধ্যে Library-তে যোগ করা হয়েছে.", 409);
  }

  const media = await prisma.mediaAsset.create({
    data: {
      name: fileName,
      fileName,
      fileUrl: storageKey,
      storageKey,
      mimeType,
      mediaType: expectedMediaType,
      fileSize: BigInt(fileSize),
      altText: altText || null,
      folder: BUCKET,
    },
    select: {
      id: true,
      name: true,
      fileName: true,
      fileUrl: true,
      storageKey: true,
      mimeType: true,
      mediaType: true,
      altText: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    success: true,
    message: "Media Library-তে ফাইল যোগ হয়েছে।",
    media: {
      ...media,
      createdAt: media.createdAt.toISOString(),
    },
  });
}

/**
 * Creates temporary read URLs for selected private media.
 * Only existing Media Library records can be signed.
 */
async function createPreviewUrls(
  url: string,
  key: string,
  data: JsonRecord
) {
  const rawIds = Array.isArray(data.mediaIds)
    ? data.mediaIds
    : typeof data.mediaId === "string"
      ? [data.mediaId]
      : [];

  const mediaIds = [
    ...new Set(
      rawIds.filter(
        (id): id is string =>
          typeof id === "string" &&
          id.length > 0 &&
          id.length <= 100
      )
    ),
  ];

  if (mediaIds.length === 0 || mediaIds.length > 100) {
    return jsonError(
      "Preview-এর জন্য 1 থেকে 100টি valid Media ID দিতে হবে।"
    );
  }

  const mediaItems = await prisma.mediaAsset.findMany({
    where: {
      id: { in: mediaIds },
      folder: BUCKET,
      storageKey: { not: null },
      mediaType: { in: ["IMAGE", "VIDEO"] },
    },
    select: {
      id: true,
      storageKey: true,
      mediaType: true,
    },
  });

  const previewUrls: Record<string, string> = {};
  const failedIds: string[] = [];

  for (const media of mediaItems) {
    const storageKey = media.storageKey;

    if (!storageKey || !isValidStorageKey(storageKey)) {
      failedIds.push(media.id);
      continue;
    }

    const endpoint =
      `${url}/storage/v1/object/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

    const response = await supabaseRequest(
      endpoint,
      "POST",
      key,
      { expiresIn: SIGNED_URL_EXPIRES_IN }
    );

    const result = await response.json().catch(() => null);

    if (!response.ok || !result || typeof result !== "object") {
      console.error("Supabase signed preview error:", result);
      failedIds.push(media.id);
      continue;
    }

    const signedPath = (result as Record<string, unknown>).signedURL;

    if (typeof signedPath !== "string" || !signedPath) {
      failedIds.push(media.id);
      continue;
    }

    previewUrls[media.id] = signedPath.startsWith("http")
      ? signedPath
      : `${url}${signedPath}`;
  }

  return NextResponse.json({
    success: true,
    expiresIn: SIGNED_URL_EXPIRES_IN,
    previewUrls,
    failedIds,
  });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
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

  const data = body as JsonRecord;
  const action =
    typeof data.action === "string"
      ? data.action
      : "";

  try {
    const { url, key } = getSupabaseConfig();

    switch (action) {
      case "sign":
        return await createUploadUrl(url, key, data);

      case "complete":
        return await completeUpload(url, key, data);

      case "preview":
        return await createPreviewUrls(url, key, data);

      default:
        return jsonError("Unknown media action.");
    }
  } catch (error) {
    console.error("Admin media API failed:", error);

    return jsonError(
      "Media প্রক্রিয়া সম্পন্ন করা যায়নি। Supabase configuration ও server logs পরীক্ষা করুন।",
      500
    );
  }
}
