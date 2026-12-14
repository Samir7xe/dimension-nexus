import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
  "image/avif": "IMAGE",
};

type JsonRecord = Record<string, unknown>;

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

function clean(value: unknown, max = 200) {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase Storage environment variables are missing."
    );
  }

  return { url, key };
}

function safeFileName(value: string) {
  return (
    value
      .split(/[\\/]/)
      .pop()
      ?.replace(/[^a-zA-Z0-9._-]/g, "-")
      .slice(0, 120) || "image"
  );
}

function encodeStoragePath(path: string) {
  return path
    .split("/")
    .map((part) => encodeURIComponent(part))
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

async function getApprovedSeller() {
  const session = await getSellerSession();

  if (!session) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      googleId: true,
    },
  });

  if (
    !user ||
    !user.googleId ||
    user.googleId !== session.googleId ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      status: true,
      isActive: true,
    },
  });

  if (
    !seller ||
    seller.status !== "APPROVED" ||
    !seller.isActive
  ) {
    return { error: "NOT_APPROVED" as const };
  }

  return { seller };
}

function authError(error: "UNAUTHORIZED" | "NOT_APPROVED") {
  if (error === "UNAUTHORIZED") {
    return json(
      {
        success: false,
        message: "Please sign in with your seller account.",
      },
      401
    );
  }

  return json(
    {
      success: false,
      message: "Only approved and active sellers can upload images.",
    },
    403
  );
}

async function createUploadUrl(
  url: string,
  key: string,
  sellerId: string,
  data: JsonRecord
) {
  const fileName = safeFileName(clean(data.fileName, 180));
  const mimeType = clean(data.mimeType, 100).toLowerCase();
  const fileSize = Number(data.fileSize);

  if (!fileName || !ALLOWED_TYPES[mimeType]) {
    return json(
      {
        success: false,
        message: "Only supported image formats are allowed.",
      },
      400
    );
  }

  if (
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return json(
      {
        success: false,
        message: "Image size must be between 1 byte and 6 MB.",
      },
      400
    );
  }

  const extension = fileName.includes(".")
    ? fileName.split(".").pop()?.toLowerCase() || "bin"
    : "bin";

  if (!/^[a-z0-9]{1,10}$/.test(extension)) {
    return json(
      {
        success: false,
        message: "Invalid image file extension.",
      },
      400
    );
  }

  const dateFolder = new Date().toISOString().slice(0, 10);

  const storageKey =
    `image/${dateFolder}/${randomUUID()}.${extension}`;

  const endpoint =
    `${url}/storage/v1/object/upload/sign/${BUCKET}/${encodeStoragePath(storageKey)}`;

  const response = await supabaseRequest(
    endpoint,
    "POST",
    key
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !result || typeof result !== "object") {
    console.error("Seller signed upload error:", result);

    return json(
      {
        success: false,
        message: "Could not create image upload URL.",
      },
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
    return json(
      {
        success: false,
        message: "Supabase did not return a valid upload token.",
      },
      502
    );
  }

  const signedUrl = returnedUrl.startsWith("http")
    ? returnedUrl
    : `${url}/storage/v1${returnedUrl}`;

  return json({
    success: true,
    signedUrl,
    token,
    storageKey,
    bucket: BUCKET,
    mimeType,
    maxFileSize: MAX_FILE_SIZE,
  });
}

async function completeUpload(
  url: string,
  key: string,
  sellerId: string,
  data: JsonRecord
) {
  const storageKey = clean(data.storageKey, 300);
  const fileName = safeFileName(clean(data.fileName, 180));
  const mimeType = clean(data.mimeType, 100).toLowerCase();
  const fileSize = Number(data.fileSize);
  const altText = clean(data.altText, 300);

  if (
    !isValidStorageKey(storageKey) ||
    !storageKey.startsWith("image/") ||
    !fileName ||
    !ALLOWED_TYPES[mimeType] ||
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return json(
      {
        success: false,
        message: "Invalid image upload information.",
      },
      400
    );
  }

  const extension = storageKey.split(".").pop()?.toLowerCase();

  if (
    !extension ||
    fileName.split(".").pop()?.toLowerCase() !== extension
  ) {
    return json(
      {
        success: false,
        message: "Image extension does not match.",
      },
      400
    );
  }

  const endpoint =
    `${url}/storage/v1/object/${BUCKET}/${encodeStoragePath(storageKey)}`;

  const objectResponse = await supabaseRequest(
    endpoint,
    "HEAD",
    key
  );

  if (!objectResponse.ok) {
    return json(
      {
        success: false,
        message: "Uploaded image was not found in Storage.",
      },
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
    return json(
      {
        success: false,
        message: "Uploaded image MIME type does not match.",
      },
      400
    );
  }

  if (
    Number.isFinite(storedSize) &&
    storedSize > 0 &&
    storedSize !== fileSize
  ) {
    return json(
      {
        success: false,
        message: "Uploaded image size does not match.",
      },
      400
    );
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: { storageKey },
    select: { id: true },
  });

  if (existing) {
    return json(
      {
        success: false,
        message: "This image has already been registered.",
      },
      409
    );
  }

  // Seller-specific folder marks ownership of this Media record.
  const sellerFolder = `seller:${sellerId}`;

  const media = await prisma.mediaAsset.create({
    data: {
      name: fileName,
      fileName,
      fileUrl: storageKey,
      storageKey,
      mimeType,
      mediaType: "IMAGE",
      fileSize: BigInt(fileSize),
      altText: altText || null,
      folder: sellerFolder,
    },
    select: {
      id: true,
      name: true,
      fileName: true,
      storageKey: true,
      mimeType: true,
      mediaType: true,
      altText: true,
      createdAt: true,
    },
  });

  return json({
    success: true,
    message: "Fashion image uploaded successfully.",
    media: {
      ...media,
      createdAt: media.createdAt.toISOString(),
    },
  }, 201);
}

export async function POST(request: NextRequest) {
  const auth = await getApprovedSeller();

  if (auth.error) {
    return authError(auth.error);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json(
      {
        success: false,
        message: "Invalid JSON request.",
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
        message: "Invalid upload request.",
      },
      400
    );
  }

  const data = body as JsonRecord;
  const action = clean(data.action, 30);

  try {
    const { url, key } = getSupabaseConfig();

    if (action === "sign") {
      return await createUploadUrl(
        url,
        key,
        auth.seller.id,
        data
      );
    }

    if (action === "complete") {
      return await completeUpload(
        url,
        key,
        auth.seller.id,
        data
      );
    }

    return json(
      {
        success: false,
        message: "Unknown image upload action.",
      },
      400
    );
  } catch (error) {
    console.error("Seller Fashion media API failed:", error);

    return json(
      {
        success: false,
        message: "Image upload could not be completed.",
      },
      500
    );
  }
    }
           
