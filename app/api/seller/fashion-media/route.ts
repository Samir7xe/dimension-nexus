
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, "IMAGE"> = {
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
  "image/avif": "IMAGE",
};

const ALLOWED_EXTENSIONS: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "image/avif": ["avif"],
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

function isObject(value: unknown): value is JsonRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase Storage environment variables are missing."
    );
  }

  const parsedUrl = new URL(url);

  if (
    parsedUrl.protocol !== "https:" &&
    parsedUrl.hostname !== "localhost"
  ) {
    throw new Error("Invalid Supabase Storage URL.");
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

function isValidStorageKey(
  value: string,
  sellerId: string
) {
  const escapedSellerId = sellerId.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const pattern = new RegExp(
    `^image/${escapedSellerId}/\\d{4}-\\d{2}-\\d{2}/[0-9a-f-]{36}\\.[a-z0-9]{1,10}$`,
    "i"
  );

  return pattern.test(value);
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

  if (
    session.provider !== "google" &&
    session.provider !== "facebook"
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      id: true,
      email: true,
      googleId: true,
      facebookId: true,
    },
  });

  if (!user) {
    return { error: "UNAUTHORIZED" as const };
  }

  const linkedProviderId =
    session.provider === "facebook"
      ? user.facebookId
      : user.googleId;

  if (
    !linkedProviderId ||
    linkedProviderId !== session.providerId ||
    user.email.toLowerCase() !== session.email.toLowerCase()
  ) {
    return { error: "UNAUTHORIZED" as const };
  }

  const seller = await prisma.sellerProfile.findUnique({
    where: {
      userId: user.id,
    },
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

function authError(
  error: "UNAUTHORIZED" | "NOT_APPROVED"
) {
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
      message:
        "Only approved and active sellers can upload Fashion images.",
    },
    403
  );
}

function validateFile(
  fileName: string,
  mimeType: string,
  fileSize: number
) {
  if (!fileName || !ALLOWED_TYPES[mimeType]) {
    return "Only JPEG, PNG, WebP, GIF and AVIF images are allowed.";
  }

  if (
    !Number.isSafeInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return "Image size must be between 1 byte and 6 MB.";
  }

  const extension = fileName
    .split(".")
    .pop()
    ?.toLowerCase();

  if (
    !extension ||
    !ALLOWED_EXTENSIONS[mimeType]?.includes(extension)
  ) {
    return "Image extension does not match its file format.";
  }

  return null;
}

function getReturnedSignedUrl(
  data: JsonRecord,
  baseUrl: string
) {
  const value =
    typeof data.url === "string"
      ? data.url
      : typeof data.signedURL === "string"
        ? data.signedURL
        : typeof data.signedUrl === "string"
          ? data.signedUrl
          : "";

  if (!value) return "";

  let signedUrl: URL;

  try {
    if (/^https?:\/\//i.test(value)) {
      signedUrl = new URL(value);
    } else if (value.startsWith("/storage/v1/")) {
      signedUrl = new URL(value, baseUrl);
    } else {
      signedUrl = new URL(
        `/storage/v1${value.startsWith("/") ? "" : "/"}${value}`,
        baseUrl
      );
    }

    const expectedOrigin = new URL(baseUrl).origin;

    if (
      signedUrl.origin !== expectedOrigin ||
      !signedUrl.pathname.includes(
        "/storage/v1/object/upload/sign/"
      )
    ) {
      return "";
    }

    return signedUrl.toString();
  } catch {
    return "";
  }
}

async function createUploadUrl(
  url: string,
  key: string,
  sellerId: string,
  data: JsonRecord
) {
  const fileName = safeFileName(
    clean(data.fileName, 180)
  );

  const mimeType = clean(
    data.mimeType,
    100
  ).toLowerCase();

  const fileSize = Number(data.fileSize);

  const validationError = validateFile(
    fileName,
    mimeType,
    fileSize
  );

  if (validationError) {
    return json(
      {
        success: false,
        message: validationError,
      },
      400
    );
  }

  const extension = fileName
    .split(".")
    .pop()!
    .toLowerCase();

  const dateFolder = new Date()
    .toISOString()
    .slice(0, 10);

  const storageKey =
    `image/${sellerId}/${dateFolder}/${randomUUID()}.${extension}`;

  const endpoint =
    `${url}/storage/v1/object/upload/sign/` +
    `${BUCKET}/${encodeStoragePath(storageKey)}`;

  const response = await supabaseRequest(
    endpoint,
    "POST",
    key
  );

  const result = await response.json().catch(() => null);

  if (!response.ok || !isObject(result)) {
    console.error(
      "Seller signed upload error:",
      result
    );

    return json(
      {
        success: false,
        message: "Could not create image upload URL.",
      },
      502
    );
  }

  const signedUrl = getReturnedSignedUrl(
    result,
    url
  );

  const token =
    typeof result.token === "string"
      ? result.token
      : "";

  if (!signedUrl || !token) {
    return json(
      {
        success: false,
        message:
          "Supabase did not return a valid upload URL or token.",
      },
      502
    );
  }

  return json({
    success: true,
    signedUrl,
    token,
    storageKey,
    bucket: BUCKET,
    mediaType: "IMAGE",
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
  const storageKey = clean(data.storageKey, 400);

  const fileName = safeFileName(
    clean(data.fileName, 180)
  );

  const mimeType = clean(
    data.mimeType,
    100
  ).toLowerCase();

  const fileSize = Number(data.fileSize);

  const altText = clean(data.altText, 300);

  const validationError = validateFile(
    fileName,
    mimeType,
    fileSize
  );

  if (
    validationError ||
    !isValidStorageKey(storageKey, sellerId)
  ) {
    return json(
      {
        success: false,
        message:
          validationError ||
          "Invalid or unauthorized Storage key.",
      },
      400
    );
  }

  const extension = storageKey
    .split(".")
    .pop()
    ?.toLowerCase();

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
    `${url}/storage/v1/object/` +
    `${BUCKET}/${encodeStoragePath(storageKey)}`;

  const objectResponse = await supabaseRequest(
    endpoint,
    "HEAD",
    key
  );

  if (!objectResponse.ok) {
    return json(
      {
        success: false,
        message:
          "Uploaded image was not found in Storage.",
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

  if (
    storedContentType &&
    storedContentType !== mimeType
  ) {
    return json(
      {
        success: false,
        message:
          "Uploaded image MIME type does not match.",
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
        message:
          "Uploaded image size does not match.",
      },
      400
    );
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: {
      storageKey,
    },
    select: {
      id: true,
    },
  });

  if (existing) {
    return json(
      {
        success: false,
        message:
          "This image has already been registered.",
      },
      409
    );
  }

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
      folder: `seller:${sellerId}`,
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

  return json(
    {
      success: true,
      message: "Fashion image uploaded successfully.",
      media: {
        ...media,
        createdAt: media.createdAt.toISOString(),
      },
    },
    201
  );
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getApprovedSeller();

    if ("error" in auth && auth.error) {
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

    if (!isObject(body)) {
      return json(
        {
          success: false,
          message: "Invalid upload request.",
        },
        400
      );
    }

    const action = clean(body.action, 30);

    const { url, key } = getSupabaseConfig();

    switch (action) {
      case "sign":
        return await createUploadUrl(
          url,
          key,
          auth.seller.id,
          body
        );

      case "complete":
        return await completeUpload(
          url,
          key,
          auth.seller.id,
          body
        );

      default:
        return json(
          {
            success: false,
            message: "Unknown image upload action.",
          },
          400
        );
    }
  } catch (error) {
    console.error(
      "Seller Fashion media API failed:",
      error
    );

    return json(
      {
        success: false,
        message:
          "Image upload could not be completed.",
      },
      500
    );
  }
}
