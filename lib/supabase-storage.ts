
import "server-only";

/**
 * DIMENSION NEXUS
 * Supabase Storage REST API helper.
 *
 * Legacy Supabase objects remain readable while new uploads
 * continue using the existing Cloudflare R2 architecture.
 *
 * Server-side only.
 * Never expose SUPABASE_SERVICE_ROLE_KEY to browser code.
 */

type StorageBucket = "product-media" | "product-apks";

type UploadOptions = {
  bucket: StorageBucket;
  storageKey: string;
  contentType?: string;
  upsert?: boolean;
  cacheControl?: number;
};

type UploadResult = {
  bucket: StorageBucket;
  storageKey: string;
  contentType: string;
  size: number;
};

type DownloadOptions = {
  range?: string;
};

export type StorageDownloadResult = {
  body: ReadableStream<Uint8Array> | null;
  status: number;
  contentType: string;
  contentLength: number | null;
  contentRange: string | null;
  etag: string | null;
  lastModified: string | null;
  cacheControl: string;
};

const ALLOWED_BUCKETS: StorageBucket[] = [
  "product-media",
  "product-apks",
];

const DEFAULT_CACHE_CONTROL = 3600;
const MAX_CACHE_CONTROL = 31536000;

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !serviceKey) {
    throw new Error(
      "Supabase Storage is not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error("Invalid SUPABASE_URL configuration.");
  }

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new Error("Invalid Supabase Storage URL configuration.");
  }

  return {
    supabaseUrl: rawUrl.replace(/\/+$/, ""),
    supabaseOrigin: parsedUrl.origin,
    serviceKey,
  };
}

function validateBucket(bucket: string): asserts bucket is StorageBucket {
  if (!ALLOWED_BUCKETS.includes(bucket as StorageBucket)) {
    throw new Error("Invalid Supabase Storage bucket.");
  }
}

function validateStorageKey(storageKey: string): string {
  if (typeof storageKey !== "string") {
    throw new Error("Invalid storage key.");
  }

  const key = storageKey.replace(/^\/+/, "");

  if (
    !key ||
    key.length > 1024 ||
    key.includes("\\") ||
    key.includes("\0") ||
    key.split("/").some(
      (part) => !part || part === "." || part === ".."
    )
  ) {
    throw new Error("Invalid storage key.");
  }

  return key;
}

function encodeStorageKey(storageKey: string): string {
  return storageKey
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

function getHeaders(serviceKey: string) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
}

function validateContentType(contentType: string): string {
  const value = contentType.trim();

  if (
    !value ||
    value.length > 160 ||
    !/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+(?:\s*;\s*[a-zA-Z0-9!#$&^_.+-]+=[a-zA-Z0-9!#$&^_.+-]+)*$/.test(
      value
    )
  ) {
    throw new Error("Invalid storage content type.");
  }

  return value;
}

function validateCacheControl(value: number): number {
  if (
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > MAX_CACHE_CONTROL
  ) {
    throw new Error("Invalid Storage cache-control duration.");
  }

  return value;
}

function getObjectEndpoint(
  supabaseUrl: string,
  bucket: StorageBucket,
  storageKey: string
) {
  return (
    `${supabaseUrl}/storage/v1/object/` +
    `${bucket}/${encodeStorageKey(storageKey)}`
  );
}

async function getErrorMessage(response: Response): Promise<string> {
  const body = await response.text().catch(() => "");

  try {
    const parsed = JSON.parse(body) as {
      message?: string;
      error?: string;
    };

    return (
      parsed.message ||
      parsed.error ||
      `Supabase Storage request failed (${response.status}).`
    );
  } catch {
    return `Supabase Storage request failed (${response.status}).`;
  }
}

/**
 * Upload a file to a private Supabase Storage bucket.
 */
export async function uploadStorageFile(
  file: Blob,
  options: UploadOptions
): Promise<UploadResult> {
  if (!(file instanceof Blob) || file.size <= 0) {
    throw new Error("Invalid or empty storage file.");
  }

  const {
    supabaseUrl,
    serviceKey,
  } = getSupabaseConfig();

  validateBucket(options.bucket);

  const storageKey = validateStorageKey(options.storageKey);

  const contentType = validateContentType(
    options.contentType ||
      file.type ||
      "application/octet-stream"
  );

  const cacheControl = validateCacheControl(
    options.cacheControl ?? DEFAULT_CACHE_CONTROL
  );

  const endpoint = getObjectEndpoint(
    supabaseUrl,
    options.bucket,
    storageKey
  );

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      ...getHeaders(serviceKey),
      "Content-Type": contentType,
      "x-upsert": options.upsert ? "true" : "false",
      "cache-control": String(cacheControl),
    },
    body: await file.arrayBuffer(),
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return {
    bucket: options.bucket,
    storageKey,
    contentType,
    size: file.size,
  };
}

/**
 * Read/download a private Storage object.
 *
 * Returns a stream instead of buffering the entire file in memory.
 * Private files are never placed in the Next.js Data Cache.
 * Optional byte ranges support partial downloads.
 */
export async function downloadStorageFile(
  bucket: StorageBucket,
  storageKey: string,
  options: DownloadOptions = {}
): Promise<StorageDownloadResult> {
  const {
    supabaseUrl,
    serviceKey,
  } = getSupabaseConfig();

  validateBucket(bucket);

  const key = validateStorageKey(storageKey);

  const headers: Record<string, string> = {
    ...getHeaders(serviceKey),
  };

  if (options.range !== undefined) {
    if (
      typeof options.range !== "string" ||
      !/^bytes=\d*-\d*$/.test(options.range) ||
      options.range === "bytes=-"
    ) {
      throw new Error("Invalid download byte range.");
    }

    headers.Range = options.range;
  }

  const response = await fetch(
    getObjectEndpoint(supabaseUrl, bucket, key),
    {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "error",
    }
  );

  if (!response.ok && response.status !== 206) {
    throw new Error(await getErrorMessage(response));
  }

  const rawLength = response.headers.get("content-length");
  const parsedLength =
    rawLength && /^\d+$/.test(rawLength)
      ? Number(rawLength)
      : null;

  return {
    body: response.body,
    status: response.status,
    contentType:
      response.headers.get("content-type") ||
      "application/octet-stream",
    contentLength:
      parsedLength !== null && Number.isSafeInteger(parsedLength)
        ? parsedLength
        : null,
    contentRange: response.headers.get("content-range"),
    etag: response.headers.get("etag"),
    lastModified: response.headers.get("last-modified"),
    cacheControl: "private, no-store",
  };
}

/**
 * Generate a temporary signed URL for a private file.
 */
export async function createSignedStorageUrl(
  bucket: StorageBucket,
  storageKey: string,
  expiresIn = 3600
): Promise<string> {
  const {
    supabaseUrl,
    supabaseOrigin,
    serviceKey,
  } = getSupabaseConfig();

  validateBucket(bucket);

  const key = validateStorageKey(storageKey);

  if (
    !Number.isInteger(expiresIn) ||
    expiresIn < 1 ||
    expiresIn > 604800
  ) {
    throw new Error(
      "Signed URL expiry must be between 1 and 604800 seconds."
    );
  }

  const encodedKey = encodeStorageKey(key);

  const endpoint =
    `${supabaseUrl}/storage/v1/object/sign/` +
    `${bucket}/${encodedKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      ...getHeaders(serviceKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const data = (await response.json()) as {
    signedURL?: string;
    signedUrl?: string;
  };

  const signedPath = data.signedURL || data.signedUrl;

  if (!signedPath || typeof signedPath !== "string") {
    throw new Error("Supabase did not return a signed URL.");
  }

  let signedUrl: URL;

  try {
    signedUrl = new URL(
      signedPath,
      `${supabaseUrl}/storage/v1/`
    );
  } catch {
    throw new Error("Supabase returned an invalid signed URL.");
  }

  const expectedPath =
    `/storage/v1/object/sign/${bucket}/${encodedKey}`;

  if (
    signedUrl.protocol !== "https:" ||
    signedUrl.origin !== supabaseOrigin ||
    signedUrl.username ||
    signedUrl.password
  ) {
    throw new Error("Supabase returned an unsafe signed URL.");
  }

  if (signedUrl.pathname === `/object/sign/${bucket}/${encodedKey}`) {
    signedUrl.pathname = expectedPath;
  }

  if (
    signedUrl.pathname !== expectedPath ||
    !signedUrl.searchParams.has("token")
  ) {
    throw new Error("Supabase returned an invalid signed URL path.");
  }

  return signedUrl.toString();
}

/**
 * Permanently delete a file from Supabase Storage.
 */
export async function deleteStorageFile(
  bucket: StorageBucket,
  storageKey: string
): Promise<void> {
  const {
    supabaseUrl,
    serviceKey,
  } = getSupabaseConfig();

  validateBucket(bucket);

  const key = validateStorageKey(storageKey);

  const endpoint =
    `${supabaseUrl}/storage/v1/object/${bucket}`;

  const response = await fetch(endpoint, {
    method: "DELETE",
    headers: {
      ...getHeaders(serviceKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prefixes: [key],
    }),
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
}
