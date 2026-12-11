import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const MAX_FILE_SIZE = 6 * 1024 * 1024;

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

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase Storage environment variables are missing.");
  }

  return { url, key };
}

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
  return value
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^a-zA-Z0-9._-]/g, "-")
    .slice(0, 120) || "upload";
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Invalid request data.");
  }

  const data = body as Record<string, unknown>;
  const action = typeof data.action === "string" ? data.action : "";

  try {
    const { url, key } = getSupabaseConfig();

    // Step 1: Create a short-lived signed upload URL.
    if (action === "sign") {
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
        return jsonError("এই Upload-এর সর্বোচ্চ File Size 6 MB।");
      }

      const mediaType = ALLOWED_TYPES[mimeType];
      const extension = fileName.includes(".")
        ? fileName.split(".").pop()?.toLowerCase() || "bin"
        : "bin";

      const storageKey =
        `${mediaType.toLowerCase()}/${new Date()
          .toISOString()
          .slice(0, 10)}/${randomUUID()}.${extension}`;

      const signResponse = await fetch(
        `${url}/storage/v1/object/upload/sign/${BUCKET}/${storageKey
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`,
        {
          method: "POST",
          headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        }
      );

      const signData = await signResponse.json().catch(() => null);

      if (!signResponse.ok || !signData) {
        console.error("Supabase signed upload failed:", signData);
        return jsonError(
          "Supabase Upload URL তৈরি করা যায়নি। Bucket ও Storage Policy পরীক্ষা করুন।",
          502
        );
      }

      const returnedUrl =
        typeof signData.url === "string" ? signData.url : "";

      const token =
        typeof signData.token === "string" ? signData.token : "";

      if (!returnedUrl || !token) {
        return jsonError("Supabase থেকে সঠিক Upload URL পাওয়া যায়নি।", 502);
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
        maxFileSize: MAX_FILE_SIZE,
      });
    }

    // Step 2: Verify the uploaded object and register it in Media Library.
    if (action === "complete") {
      const storageKey =
        typeof data.storageKey === "string" ? data.storageKey : "";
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
        !storageKey ||
        storageKey.startsWith("/") ||
        storageKey.includes("..") ||
        !fileName ||
        !ALLOWED_TYPES[mimeType] ||
        !Number.isSafeInteger(fileSize) ||
        fileSize <= 0 ||
        fileSize > MAX_FILE_SIZE
      ) {
        return jsonError("Media information is invalid.");
      }

      const objectResponse = await fetch(
        `${url}/storage/v1/object/${BUCKET}/${storageKey
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`,
        {
          method: "HEAD",
          headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
          },
          cache: "no-store",
        }
      );

      if (!objectResponse.ok) {
        return jsonError(
          "Storage-এ Upload পাওয়া যায়নি। Upload সম্পন্ন হয়েছে কি না পরীক্ষা করুন।",
          400
        );
      }

      const media = await prisma.mediaAsset.create({
        data: {
          name: fileName,
          fileName,
          fileUrl: storageKey,
          storageKey,
          mimeType,
          mediaType: ALLOWED_TYPES[mimeType],
          fileSize: BigInt(fileSize),
          altText: altText || null,
          folder: "product-media",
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

    return jsonError("Unknown media action.");
  } catch (error) {
    console.error("Admin media upload failed:", error);

    return jsonError(
      "Media Upload প্রক্রিয়া সম্পন্ন করা যায়নি। Server configuration পরীক্ষা করুন।",
      500
    );
  }
        }
