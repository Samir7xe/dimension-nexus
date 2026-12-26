
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import {
  createR2PresignedGetUrl,
  getR2ObjectInfo,
} from "@/lib/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;
const MAX_JSON_BODY_SIZE = 32 * 1024;
const SIGNED_URL_EXPIRES_IN = 60 * 60;
const MAX_PREVIEW_IDS = 100;

// External Storage requests must not wait indefinitely.
const EXTERNAL_REQUEST_TIMEOUT_MS = 15_000;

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
      headers: { "Cache-Control": "no-store" },
    }
  );
}

function jsonSuccess(data: JsonRecord) {
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !key) {
    throw new Error("Supabase Storage configuration is missing.");
  }

  const parsedUrl = new URL(rawUrl);
  const localhost =
    parsedUrl.hostname === "localhost" ||
    parsedUrl.hostname === "127.0.0.1";

  if (
    parsedUrl.protocol !== "https:" &&
    !(localhost && parsedUrl.protocol === "http:")
  ) {
    throw new Error("Invalid Supabase URL protocol.");
  }

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new Error("Invalid Supabase URL configuration.");
  }

  return {
    url: parsedUrl.origin,
    key,
  };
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

function isValidSupabaseStorageKey(value: string) {
  return /^image\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i.test(
    value
  );
}

function isValidR2MediaKey(value: string) {
  return /^products\/media\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i.test(
    value
  );
}

function normalizeStorageUrl(
  value: string,
  baseUrl: string,
  expectedPath: string
): string | null {
  try {
    const origin = new URL(baseUrl).origin;
    const candidate = new URL(value, `${origin}/storage/v1`);

    if (
      candidate.origin !== origin ||
      !["https:", "http:"].includes(candidate.protocol) ||
      candidate.username ||
      candidate.password
    ) {
      return null;
    }

    let storagePath = candidate.pathname;

    if (storagePath.startsWith("/storage/v1/")) {
      storagePath = storagePath.slice("/storage/v1".length);
    }

    if (!storagePath.startsWith(expectedPath)) {
      return null;
    }

    candidate.pathname = `/storage/v1${storagePath}`;
    return candidate.toString();
  } catch {
    return null;
  }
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
    ...extraHeaders,
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  try {
    return await fetch(path, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(EXTERNAL_REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new Error(
        `Supabase ${method} request timed out after ${
          EXTERNAL_REQUEST_TIMEOUT_MS / 1000
        } seconds.`
      );
    }

    throw error;
  }
}

function getErrorMessage(data: unknown) {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const field of ["message", "error", "error_description"]) {
      if (typeof record[field] === "string") {
        return record[field] as string;
      }
    }
  }

  return "Supabase Storage request failed.";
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
    const signature = new TextDecoder().decode(bytes.slice(0, 6));
    return signature === "GIF87a" || signature === "GIF89a";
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
      (signature.includes("avif") || signature.includes("avis"))
    );
  }

  return false;
}

async function readFirstBytes(
  response: Response,
  maximum = 64
): Promise<Uint8Array> {
  if (!response.body) return new Uint8Array();

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < maximum) {
      const result = await reader.read();
      if (result.done) break;

      const chunk = result.value.slice(0, maximum - total);
      chunks.push(chunk);
      total += chunk.length;

      if (chunk.length < result.value.length) break;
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
 * New image uploads use Supabase Storage.
 * Existing R2 media remains supported for compatibility.
 */
async function createUploadUrl(data: JsonRecord) {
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

  const { url, key } = getSupabaseConfig();
  const dateFolder = new Date().toISOString().slice(0, 10);

  const storageKey =
    `image/${dateFolder}/${randomUUID()}.${typeConfig.extension}`;

  const endpoint =
    `${url}/storage/v1/object/upload/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

  console.info("[Admin Media] Creating Supabase upload URL.");

  const response = await supabaseRequest(
    endpoint,
    "POST",
    key,
    { upsert: false }
  );

  const result = await response.json().catch(() => null);

  if (
    !response.ok ||
    !result ||
    typeof result !== "object"
  ) {
    console.error(
      "Supabase signed upload URL failed:",
      getErrorMessage(result)
    );

    return jsonError(
      "Supabase Storage-এ Upload URL তৈরি করা যায়নি।",
      502
    );
  }

  const responseData = result as Record<string, unknown>;

  const signedPath =
    typeof responseData.signedURL === "string"
      ? responseData.signedURL
      : typeof responseData.signedUrl === "string"
        ? responseData.signedUrl
        : typeof responseData.url === "string"
          ? responseData.url
          : "";

  const token =
    typeof responseData.token === "string"
      ? responseData.token
      : "";

  const signedUrl = signedPath
    ? normalizeStorageUrl(
        signedPath,
        url,
        `/object/upload/sign/${BUCKET}/`
      )
    : null;

  if (!signedUrl || !token || token.length > 4096) {
    console.error(
      "Supabase returned an invalid signed upload response."
    );

    return jsonError(
      "Supabase Storage একটি valid Upload URL দেয়নি।",
      502
    );
  }

  console.info("[Admin Media] Supabase upload URL created.");

  return jsonSuccess({
    success: true,
    storageProvider: "supabase",
    signedUrl,
    token,
    storageKey,
    mediaType: typeConfig.mediaType,
    mimeType,
    maxFileSize: MAX_FILE_SIZE,
    uploadHeaders: {
      "Content-Type": mimeType,
      "cache-control": "max-age=31536000",
    },
  });
}

/**
 * Verify old R2 media objects before accepting their completion.
 */
async function verifyR2Image(
  storageKey: string,
  mimeType: string,
  fileSize: number
) {
  if (!isValidR2MediaKey(storageKey)) {
    throw new Error("Invalid R2 media storage key.");
  }

  const objectInfo = await getR2ObjectInfo(storageKey);

  if (!objectInfo) {
    throw new Error("R2-তে Uploaded Image পাওয়া যায়নি।");
  }

  if (
    objectInfo.size !== fileSize ||
    objectInfo.size <= 0 ||
    objectInfo.size > MAX_FILE_SIZE
  ) {
    throw new Error("Uploaded Image-এর প্রকৃত Size মেলেনি।");
  }

  const storedContentType = objectInfo.contentType
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (storedContentType !== mimeType) {
    throw new Error("Uploaded Image-এর MIME type মেলেনি।");
  }

  const previewUrl = await createR2PresignedGetUrl(
    storageKey,
    300
  );

  const response = await fetch(previewUrl, {
    method: "GET",
    headers: {
      Range: "bytes=0-63",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(EXTERNAL_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok && response.status !== 206) {
    throw new Error("Uploaded Image-এর File verification করা যায়নি।");
  }

  const bytes = await readFirstBytes(response);

  if (!hasValidImageSignature(bytes, mimeType)) {
    throw new Error("Uploaded File-টি অনুমোদিত Image Format নয়।");
  }
}

/**
 * Register media only after the stored object has been verified.
 * Supports existing R2 objects and Supabase Storage objects.
 */
async function completeUpload(data: JsonRecord) {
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
    !fileName ||
    !typeConfig ||
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return jsonError("Image information সঠিক নয়।");
  }

  const isR2 = isValidR2MediaKey(storageKey);
  const isSupabase = isValidSupabaseStorageKey(storageKey);

  if (!isR2 && !isSupabase) {
    return jsonError("Invalid media storage key.");
  }

  if (isR2) {
    console.info("[Admin Media] Verifying existing R2 image.");
    await verifyR2Image(storageKey, mimeType, fileSize);
  } else {
    const { url, key } = getSupabaseConfig();

    const objectEndpoint =
      `${url}/storage/v1/object/${BUCKET}/${encodeStoragePath(storageKey)}`;

    console.info("[Admin Media] Checking Supabase uploaded object.");

    const objectResponse = await supabaseRequest(
      objectEndpoint,
      "HEAD",
      key
    );

    if (!objectResponse.ok) {
      return jsonError(
        "Storage-এ Upload পাওয়া যায়নি। Upload সম্পন্ন হয়েছে কি না পরীক্ষা করুন。",
        400
      );
    }

    const storedContentType = objectResponse.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    const storedSize = Number(
      objectResponse.headers.get("content-length")
    );

    if (storedContentType && storedContentType !== mimeType) {
      return jsonError(
        "Uploaded Image-এর MIME type মেলেনি。",
        400
      );
    }

    if (
      Number.isSafeInteger(storedSize) &&
      storedSize > 0 &&
      storedSize !== fileSize
    ) {
      return jsonError(
        "Uploaded Image-এর Size মেলেনি。",
        400
      );
    }

    if (
      Number.isSafeInteger(storedSize) &&
      storedSize > MAX_FILE_SIZE
    ) {
      return jsonError(
        "Uploaded Image-এর Size 6 MB-এর বেশি。",
        400
      );
    }

    console.info("[Admin Media] Verifying image file signature.");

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
        "Uploaded Image-এর File verification করা যায়নি。",
        400
      );
    }

    const imageBytes = await readFirstBytes(verificationResponse);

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
        "Uploaded Image-এর প্রকৃত Size মেলেনি。",
        400
      );
    }

    if (!hasValidImageSignature(imageBytes, mimeType)) {
      return jsonError(
        "Uploaded File-টি অনুমোদিত Image Format নয়。",
        400
      );
    }
  }

  console.info("[Admin Media] Checking existing media record.");

  const existing = await prisma.mediaAsset.findFirst({
    where: { storageKey },
    select: { id: true },
  });

  if (existing) {
    return jsonError(
      "এই Image ইতিমধ্যে Library-তে যোগ করা হয়েছে。",
      409
    );
  }

  try {
    console.info("[Admin Media] Saving media record to database.");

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

    console.info("[Admin Media] Media record saved successfully.");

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
        "এই Image ইতিমধ্যে Library-তে যোগ করা হয়েছে。",
        409
      );
    }

    throw error;
  }
}

async function createPreviewUrls(data: JsonRecord) {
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
    },
  });

  const previewUrls: Record<string, string> = {};
  const failedIds = new Set<string>();

  let supabaseConfig:
    | { url: string; key: string }
    | null = null;

  for (const media of mediaItems) {
    const storageKey = media.storageKey;

    if (!storageKey) {
      failedIds.add(media.id);
      continue;
    }

    try {
      if (isValidR2MediaKey(storageKey)) {
        previewUrls[media.id] = await createR2PresignedGetUrl(
          storageKey,
          SIGNED_URL_EXPIRES_IN
        );
        continue;
      }

      if (!isValidSupabaseStorageKey(storageKey)) {
        failedIds.add(media.id);
        continue;
      }

      supabaseConfig ??= getSupabaseConfig();

      const endpoint =
        `${supabaseConfig.url}/storage/v1/object/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

      const response = await supabaseRequest(
        endpoint,
        "POST",
        supabaseConfig.key,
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

      const signedUrl = signedPath
        ? normalizeStorageUrl(
            signedPath,
            supabaseConfig.url,
            `/object/sign/${BUCKET}/`
          )
        : null;

      if (!signedUrl) {
        failedIds.add(media.id);
        continue;
      }

      previewUrls[media.id] = signedUrl;
    } catch (error) {
      console.error("Media preview URL failed:", error);
      failedIds.add(media.id);
    }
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
  if (!(await getAdminSession())) {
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

  const requestId = randomUUID();
  const startedAt = Date.now();

  console.info("[Admin Media] Request started.", {
    requestId,
    action,
  });

  try {
    let response: NextResponse;

    switch (action) {
      case "sign":
        response = await createUploadUrl(data);
        break;

      case "complete":
        response = await completeUpload(data);
        break;

      case "preview":
        response = await createPreviewUrls(data);
        break;

      default:
        response = jsonError("Unknown media action.");
        break;
    }

    console.info("[Admin Media] Request completed.", {
      requestId,
      action,
      durationMs: Date.now() - startedAt,
      status: response.status,
    });

    return response;
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError" ||
        error.message.toLowerCase().includes("timed out"));

    console.error("[Admin Media] Request failed.", {
      requestId,
      action,
      durationMs: Date.now() - startedAt,
      error:
        error instanceof Error
          ? error.message
          : String(error),
    });

    if (isTimeout) {
      return jsonError(
        "Storage সার্ভার নির্ধারিত সময়ের মধ্যে উত্তর দেয়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
        504
      );
    }

    return jsonError(
      "Media প্রক্রিয়া সম্পন্ন করা যায়নি। Supabase/R2 configuration ও server logs পরীক্ষা করুন।",
      500
    );
  }
}
