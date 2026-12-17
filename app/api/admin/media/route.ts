
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;
const MAX_JSON_BODY_SIZE = 32 * 1024;
const SIGNED_URL_EXPIRES_IN = 60 * 60;
const MAX_PREVIEW_IDS = 100;

const ALLOWED_TYPES: Record<
  string,
  { mediaType: "IMAGE"; extension: string }
> = {
  "image/jpeg": { mediaType: "IMAGE", extension: "jpg" },
  "image/png": { mediaType: "IMAGE", extension: "png" },
  "image/webp": { mediaType: "IMAGE", extension: "webp" },
  "image/gif": { mediaType: "IMAGE", extension: "gif" },
  "image/avif": { mediaType: "IMAGE", extension: "avif" },
};

type JsonRecord = Record<string, unknown>;

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

function jsonSuccess(data: JsonRecord) {
  return NextResponse.json(
    data,
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !key) {
    throw new Error(
      "Supabase Storage environment variables are missing."
    );
  }

  const parsedUrl = new URL(rawUrl);

  const isLocalhost =
    parsedUrl.hostname === "localhost" ||
    parsedUrl.hostname === "127.0.0.1";

  if (
    parsedUrl.protocol !== "https:" &&
    !(isLocalhost && parsedUrl.protocol === "http:")
  ) {
    throw new Error("Invalid Supabase URL protocol.");
  }

  return {
    url: parsedUrl.origin,
    key,
  };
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
      .replace(/^\.+/, "")
      .slice(0, 120) || ""
  );
}

function encodeStoragePath(path: string) {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function isValidStorageKey(value: string) {
  return /^image\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i.test(
    value
  );
}

async function supabaseRequest(
  path: string,
  method: string,
  key: string,
  body?: JsonRecord,
  extraHeaders?: Record<string, string>
) {
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extraHeaders,
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  return fetch(path, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    redirect: "error",
  });
}

function getErrorMessage(data: unknown) {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const field of [
      "message",
      "error",
      "error_description",
    ]) {
      if (typeof record[field] === "string") {
        return record[field] as string;
      }
    }
  }

  return "Supabase Storage request failed.";
}

function isAllowedSupabaseUrl(
  value: string,
  baseUrl: string
) {
  try {
    const candidate = new URL(value, baseUrl);

    return (
      candidate.origin === new URL(baseUrl).origin &&
      ["https:", "http:"].includes(candidate.protocol)
    );
  } catch {
    return false;
  }
}

function hasValidImageSignature(
  bytes: Uint8Array,
  mimeType: string
) {
  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/gif") {
    const signature = new TextDecoder().decode(
      bytes.slice(0, 6)
    );

    return (
      signature === "GIF87a" ||
      signature === "GIF89a"
    );
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP"
    );
  }

  if (mimeType === "image/avif") {
    if (bytes.length < 12) return false;

    const signature = new TextDecoder().decode(
      bytes.slice(4, Math.min(bytes.length, 64))
    );

    return (
      signature.startsWith("ftyp") &&
      (signature.includes("avif") ||
        signature.includes("avis"))
    );
  }

  return false;
}

async function readFirstBytes(
  response: Response,
  maximum = 64
): Promise<Uint8Array> {
  if (!response.body) {
    return new Uint8Array();
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < maximum) {
      const result = await reader.read();

      if (result.done) break;

      const remaining = maximum - total;
      const chunk = result.value.slice(0, remaining);

      chunks.push(chunk);
      total += chunk.length;

      if (chunk.length < result.value.length) {
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  const output = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

function getTotalSize(
  headSize: string | null,
  rangeHeader: string | null,
  responseSize: string | null
) {
  const headValue = Number(headSize);

  if (Number.isSafeInteger(headValue) && headValue > 0) {
    return headValue;
  }

  const rangeMatch = rangeHeader?.match(/\/(\d+)$/);

  if (rangeMatch) {
    const rangeValue = Number(rangeMatch[1]);

    if (Number.isSafeInteger(rangeValue) && rangeValue > 0) {
      return rangeValue;
    }
  }

  const responseValue = Number(responseSize);

  if (
    Number.isSafeInteger(responseValue) &&
    responseValue > 0
  ) {
    return responseValue;
  }

  return null;
}

/**
 * Creates a signed upload URL for approved image formats.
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
      ? data.mimeType.toLowerCase().trim()
      : "";

  const fileSize = Number(data.fileSize);
  const typeConfig = ALLOWED_TYPES[mimeType];

  if (!fileName || !typeConfig) {
    return jsonError(
      "শুধু অনুমোদিত Image Format Upload করা যাবে।"
    );
  }

  if (
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return jsonError(
      "প্রতিটি Image-এর সর্বোচ্চ Size 6 MB হতে পারবে।"
    );
  }

  const dateFolder = new Date()
    .toISOString()
    .slice(0, 10);

  const storageKey =
    `image/${dateFolder}/${randomUUID()}.${typeConfig.extension}`;

  const endpoint =
    `${url}/storage/v1/object/upload/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

  const response = await supabaseRequest(
    endpoint,
    "POST",
    key
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !result || typeof result !== "object") {
    console.error(
      "Supabase signed upload error:",
      getErrorMessage(result)
    );

    return jsonError(
      "Upload URL তৈরি করা যায়নি। Supabase Bucket ও Storage configuration পরীক্ষা করুন।",
      502
    );
  }

  const responseData = result as Record<string, unknown>;

  const returnedUrl =
    typeof responseData.url === "string"
      ? responseData.url
      : typeof responseData.signedURL === "string"
        ? responseData.signedURL
        : "";

  const token =
    typeof responseData.token === "string"
      ? responseData.token
      : "";

  if (
    !returnedUrl ||
    !token ||
    !isAllowedSupabaseUrl(
      returnedUrl,
      `${url}/storage/v1`
    )
  ) {
    return jsonError(
      "Supabase থেকে সঠিক Signed Upload URL পাওয়া যায়নি।",
      502
    );
  }

  const signedUrl = returnedUrl.startsWith("http")
    ? returnedUrl
    : `${url}/storage/v1${returnedUrl.startsWith("/") ? returnedUrl : `/${returnedUrl}`}`;

  return jsonSuccess({
    success: true,
    signedUrl,
    token,
    storageKey,
    bucket: BUCKET,
    mediaType: typeConfig.mediaType,
    mimeType,
    maxFileSize: MAX_FILE_SIZE,
  });
}

/**
 * Verifies the stored image and creates its Media Library record.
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
      ? data.mimeType.toLowerCase().trim()
      : "";

  const fileSize = Number(data.fileSize);

  const altText =
    typeof data.altText === "string"
      ? data.altText.trim().slice(0, 300)
      : "";

  const typeConfig = ALLOWED_TYPES[mimeType];

  if (
    !isValidStorageKey(storageKey) ||
    !fileName ||
    !typeConfig ||
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return jsonError("Image information সঠিক নয়।");
  }

  if (!storageKey.startsWith("image/")) {
    return jsonError(
      "শুধু Image Storage path অনুমোদিত।"
    );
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
    objectResponse.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

  const storedSize = Number(
    objectResponse.headers.get("content-length")
  );

  if (
    storedContentType &&
    storedContentType !== mimeType
  ) {
    return jsonError(
      "Uploaded Image-এর MIME type মেলেনি।",
      400
    );
  }

  if (
    Number.isSafeInteger(storedSize) &&
    storedSize > 0 &&
    storedSize !== fileSize
  ) {
    return jsonError(
      "Uploaded Image-এর Size মেলেনি।",
      400
    );
  }

  if (
    Number.isSafeInteger(storedSize) &&
    storedSize > MAX_FILE_SIZE
  ) {
    return jsonError(
      "Uploaded Image-এর Size 6 MB-এর বেশি।",
      400
    );
  }

  // Verify the actual image signature, not only the supplied MIME type.
  const verificationResponse = await supabaseRequest(
    objectEndpoint,
    "GET",
    key,
    undefined,
    { Range: "bytes=0-63" }
  );

  if (
    !verificationResponse.ok ||
    ![200, 206].includes(verificationResponse.status)
  ) {
    return jsonError(
      "Uploaded Image-এর File verification করা যায়নি।",
      400
    );
  }

  const imageBytes = await readFirstBytes(
    verificationResponse
  );

  const actualSize = getTotalSize(
    objectResponse.headers.get("content-length"),
    verificationResponse.headers.get("content-range"),
    verificationResponse.headers.get("content-length")
  );

  if (
    actualSize !== null &&
    (actualSize !== fileSize || actualSize > MAX_FILE_SIZE)
  ) {
    return jsonError(
      "Uploaded Image-এর প্রকৃত Size মেলেনি।",
      400
    );
  }

  if (
    !hasValidImageSignature(imageBytes, mimeType)
  ) {
    return jsonError(
      "Uploaded File-টি অনুমোদিত Image Format নয়।",
      400
    );
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: { storageKey },
    select: { id: true },
  });

  if (existing) {
    return jsonError(
      "এই Image ইতিমধ্যে Library-তে যোগ করা হয়েছে।",
      409
    );
  }

  try {
    const media = await prisma.mediaAsset.create({
      data: {
        name: fileName,
        fileName,
        fileUrl: storageKey,
        storageKey,
        mimeType,
        mediaType: typeConfig.mediaType,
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

    return jsonSuccess({
      success: true,
      message: "Media Library-তে Image যোগ হয়েছে।",
      media: {
        ...media,
        createdAt: media.createdAt.toISOString(),
      },
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return jsonError(
        "এই Image ইতিমধ্যে Library-তে যোগ করা হয়েছে।",
        409
      );
    }

    throw error;
  }
}

/**
 * Creates temporary read URLs for selected images only.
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

  if (
    mediaIds.length === 0 ||
    mediaIds.length > MAX_PREVIEW_IDS
  ) {
    return jsonError(
      "Preview-এর জন্য 1 থেকে 100টি valid Image ID দিতে হবে।"
    );
  }

  const mediaItems = await prisma.mediaAsset.findMany({
    where: {
      id: { in: mediaIds },
      folder: BUCKET,
      storageKey: { not: null },
      mediaType: "IMAGE",
    },
    select: {
      id: true,
      storageKey: true,
      mediaType: true,
    },
  });

  const previewUrls: Record<string, string> = {};
  const failedIds = new Set<string>();

  for (const media of mediaItems) {
    const storageKey = media.storageKey;

    if (
      !storageKey ||
      !isValidStorageKey(storageKey)
    ) {
      failedIds.add(media.id);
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

    if (
      !response.ok ||
      !result ||
      typeof result !== "object"
    ) {
      console.error(
        "Supabase signed preview error:",
        getErrorMessage(result)
      );

      failedIds.add(media.id);
      continue;
    }

    const responseData = result as Record<string, unknown>;

    const signedPath =
      typeof responseData.signedURL === "string"
        ? responseData.signedURL
        : typeof responseData.signedUrl === "string"
          ? responseData.signedUrl
          : "";

    if (
      !signedPath ||
      !isAllowedSupabaseUrl(signedPath, url)
    ) {
      failedIds.add(media.id);
      continue;
    }

    previewUrls[media.id] = signedPath.startsWith("http")
      ? signedPath
      : `${url}${signedPath.startsWith("/") ? signedPath : `/${signedPath}`}`;
  }

  const foundIds = new Set(
    mediaItems.map((media) => media.id)
  );

  for (const id of mediaIds) {
    if (!foundIds.has(id)) {
      failedIds.add(id);
    }
  }

  return jsonSuccess({
    success: true,
    expiresIn: SIGNED_URL_EXPIRES_IN,
    previewUrls,
    failedIds: [...failedIds],
  });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (
    (origin && origin !== request.nextUrl.origin) ||
    fetchSite === "cross-site"
  ) {
    return jsonError("Cross-origin request is not allowed.", 403);
  }

  const contentLength = Number(
    request.headers.get("content-length")
  );

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_JSON_BODY_SIZE
  ) {
    return jsonError("Request body is too large.", 413);
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return jsonError("Invalid request body.");
  }

  if (
    new TextEncoder().encode(rawBody).byteLength >
    MAX_JSON_BODY_SIZE
  ) {
    return jsonError("Request body is too large.", 413);
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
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
