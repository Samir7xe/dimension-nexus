
import "server-only";

import {
  createR2PresignedGetUrl,
  createR2PresignedPutUrl,
} from "@/lib/r2-storage";
import {
  downloadStorageFile,
  uploadStorageFile,
} from "@/lib/supabase-storage";

export const MAX_BACKUP_MEDIA_FILE_SIZE = 6 * 1024 * 1024;
export const MAX_BACKUP_MEDIA_FILES = 5000;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export type BackupMediaProvider = "supabase" | "r2";

export type BackupMediaObject = {
  storageKey: string;
  provider: BackupMediaProvider;
  contentType: string;
  fileName: string;
  size: number;
  data: string;
};

export type BackupMediaMetadata = {
  storageKey: string;
  provider: BackupMediaProvider;
  contentType: string;
  fileName: string;
  size: number;
};

function validateContentType(value: string): string {
  const contentType = value
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    throw new Error("Unsupported image content type.");
  }

  return contentType;
}

function validateStorageKey(
  storageKey: string,
  provider: BackupMediaProvider
): string {
  if (
    typeof storageKey !== "string" ||
    storageKey.length > 1024 ||
    storageKey.includes("\\") ||
    storageKey.includes("\0") ||
    storageKey.split("/").some(
      (part) => !part || part === "." || part === ".."
    )
  ) {
    throw new Error("Invalid media storage key.");
  }

  const supabasePattern =
    /^image\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i;

  const r2Pattern =
    /^products\/media\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/i;

  if (
    provider === "supabase" &&
    !supabasePattern.test(storageKey)
  ) {
    throw new Error("Invalid Supabase media key.");
  }

  if (
    provider === "r2" &&
    !r2Pattern.test(storageKey)
  ) {
    throw new Error("Invalid R2 media key.");
  }

  return storageKey;
}

function validateFileName(value: string): string {
  const fileName = value
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/^\.+/, "")
    .slice(0, 120);

  if (!fileName) {
    throw new Error("Invalid media file name.");
  }

  return fileName;
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

function base64ToBytes(value: string): Uint8Array {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > Math.ceil(
      (MAX_BACKUP_MEDIA_FILE_SIZE * 4) / 3
    ) + 8 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(value) ||
    value.length % 4 !== 0
  ) {
    throw new Error("Invalid media backup data.");
  }

  const buffer = Buffer.from(value, "base64");

  if (
    buffer.length === 0 ||
    buffer.length > MAX_BACKUP_MEDIA_FILE_SIZE ||
    buffer.toString("base64") !== value
  ) {
    throw new Error("Media backup file size is invalid.");
  }

  return new Uint8Array(buffer);
}

function verifyImageSignature(
  bytes: Uint8Array,
  contentType: string
): boolean {
  if (bytes.length < 12) return false;

  switch (contentType) {
    case "image/jpeg":
      return (
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
      );

    case "image/png":
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );

    case "image/gif":
      return (
        String.fromCharCode(...bytes.slice(0, 6)) === "GIF87a" ||
        String.fromCharCode(...bytes.slice(0, 6)) === "GIF89a"
      );

    case "image/webp":
      return (
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
      );

    case "image/avif": {
      const signature = new TextDecoder().decode(
        bytes.slice(4, 64)
      );

      return (
        signature.startsWith("ftyp") &&
        (signature.includes("avif") ||
          signature.includes("avis"))
      );
    }

    default:
      return false;
  }
}

function streamToBytes(
  stream: ReadableStream<Uint8Array> | null,
  maximum: number
): Promise<Uint8Array> {
  if (!stream) {
    throw new Error("Storage returned an empty file stream.");
  }

  return new Promise(async (resolve, reject) => {
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
      while (true) {
        const result = await reader.read();

        if (result.done) break;

        total += result.value.byteLength;

        if (total > maximum) {
          await reader.cancel();
          throw new Error("Media file exceeds the allowed size.");
        }

        chunks.push(result.value);
      }

      const output = new Uint8Array(total);
      let offset = 0;

      for (const chunk of chunks) {
        output.set(chunk, offset);
        offset += chunk.byteLength;
      }

      resolve(output);
    } catch (error) {
      reject(error);
    } finally {
      reader.releaseLock();
    }
  });
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

/**
 * Download one image from its original storage provider.
 * The image is returned as Base64 for the media backup manifest.
 */
export async function exportMediaObject(
  metadata: BackupMediaMetadata
): Promise<BackupMediaObject> {
  const provider = metadata.provider;

  const storageKey = validateStorageKey(
    metadata.storageKey,
    provider
  );

  const contentType = validateContentType(
    metadata.contentType
  );

  const fileName = validateFileName(metadata.fileName);

  if (
    !Number.isSafeInteger(metadata.size) ||
    metadata.size <= 0 ||
    metadata.size > MAX_BACKUP_MEDIA_FILE_SIZE
  ) {
    throw new Error("Invalid media file size.");
  }

  let bytes: Uint8Array;

  if (provider === "r2") {
    const url = await createR2PresignedGetUrl(
      storageKey,
      300
    );

    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
    });

    if (!response.ok || !response.body) {
      throw new Error("Could not download the R2 media object.");
    }

    const responseType = response.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (responseType && responseType !== contentType) {
      throw new Error("R2 media content type does not match.");
    }

    bytes = await streamToBytes(
      response.body,
      MAX_BACKUP_MEDIA_FILE_SIZE
    );
  } else {
    const result = await downloadStorageFile(
      "product-media",
      storageKey
    );

    if (result.status !== 200) {
      throw new Error("Could not download the Supabase media object.");
    }

    const responseType = result.contentType
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (responseType !== contentType) {
      throw new Error("Supabase media content type does not match.");
    }

    bytes = await streamToBytes(
      result.body,
      MAX_BACKUP_MEDIA_FILE_SIZE
    );
  }

  if (
    bytes.byteLength !== metadata.size ||
    !verifyImageSignature(bytes, contentType)
  ) {
    throw new Error("Media file verification failed.");
  }

  return {
    storageKey,
    provider,
    contentType,
    fileName,
    size: bytes.byteLength,
    data: bytesToBase64(bytes),
  };
}

/**
 * Restore one image to its original storage provider.
 * Existing objects are not overwritten.
 */
export async function restoreMediaObject(
  backup: BackupMediaObject
): Promise<{
  storageKey: string;
  provider: BackupMediaProvider;
  size: number;
}> {
  const provider = backup.provider;

  if (provider !== "supabase" && provider !== "r2") {
    throw new Error("Unsupported media storage provider.");
  }

  const storageKey = validateStorageKey(
    backup.storageKey,
    provider
  );

  const contentType = validateContentType(
    backup.contentType
  );

  validateFileName(backup.fileName);

  if (
    !Number.isSafeInteger(backup.size) ||
    backup.size <= 0 ||
    backup.size > MAX_BACKUP_MEDIA_FILE_SIZE
  ) {
    throw new Error("Invalid restore media file size.");
  }

  const bytes = base64ToBytes(backup.data);

  if (
    bytes.byteLength !== backup.size ||
    !verifyImageSignature(bytes, contentType)
  ) {
    throw new Error("Restored image verification failed.");
  }

  if (provider === "supabase") {
    await uploadStorageFile(
      new Blob([toArrayBuffer(bytes)], {
        type: contentType,
      }),
      {
        bucket: "product-media",
        storageKey,
        contentType,
        upsert: false,
        cacheControl: 3600,
      }
    );
  } else {
    const uploadUrl = await createR2PresignedPutUrl(
      storageKey,
      contentType,
      300
    );

    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
      },
      body: toArrayBuffer(bytes),
      cache: "no-store",
      redirect: "error",
    });

    if (!response.ok) {
      throw new Error("Could not restore the R2 media object.");
    }
  }

  return {
    storageKey,
    provider,
    size: bytes.byteLength,
  };
}
