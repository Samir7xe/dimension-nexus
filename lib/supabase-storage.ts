/**
 * DIMENSION NEXUS
 * Supabase Storage REST API helper
 *
 * Server-side only.
 * Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 */

type StorageBucket = "product-media" | "product-apks";

type UploadOptions = {
  bucket: StorageBucket;
  storageKey: string;
  contentType?: string;
  upsert?: boolean;
};

type UploadResult = {
  bucket: StorageBucket;
  storageKey: string;
  contentType: string;
  size: number;
};

const ALLOWED_BUCKETS: StorageBucket[] = [
  "product-media",
  "product-apks",
];

function getSupabaseConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Supabase Storage is not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return { supabaseUrl, serviceKey };
}

function validateBucket(bucket: string): asserts bucket is StorageBucket {
  if (!ALLOWED_BUCKETS.includes(bucket as StorageBucket)) {
    throw new Error("Invalid Supabase Storage bucket.");
  }
}

function validateStorageKey(storageKey: string): string {
  const key = storageKey.replace(/^\/+/, "");

  if (
    !key ||
    key.length > 1024 ||
    key.includes("\\") ||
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

async function getErrorMessage(response: Response): Promise<string> {
  const body = await response.text();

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
  const { supabaseUrl, serviceKey } = getSupabaseConfig();

  validateBucket(options.bucket);

  const storageKey = validateStorageKey(options.storageKey);
  const contentType =
    options.contentType ||
    file.type ||
    "application/octet-stream";

  const encodedKey = encodeStorageKey(storageKey);

  const endpoint =
    `${supabaseUrl}/storage/v1/object/` +
    `${options.bucket}/${encodedKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      ...getHeaders(serviceKey),
      "Content-Type": contentType,
      "x-upsert": options.upsert ? "true" : "false",
      "cache-control": "3600",
    },
    body: await file.arrayBuffer(),
    cache: "no-store",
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
 * Generate a temporary signed URL for a private file.
 */
export async function createSignedStorageUrl(
  bucket: StorageBucket,
  storageKey: string,
  expiresIn = 3600
): Promise<string> {
  const { supabaseUrl, serviceKey } = getSupabaseConfig();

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

  const endpoint =
    `${supabaseUrl}/storage/v1/object/sign/` +
    `${bucket}/${encodeStorageKey(key)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      ...getHeaders(serviceKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const data = (await response.json()) as {
    signedURL?: string;
    signedUrl?: string;
  };

  const signedPath = data.signedURL || data.signedUrl;

  if (!signedPath) {
    throw new Error(
      "Supabase did not return a signed URL."
    );
  }

  if (/^https?:\/\//i.test(signedPath)) {
    return signedPath;
  }

  if (signedPath.startsWith("/storage/v1/")) {
    return `${supabaseUrl}${signedPath}`;
  }

  return `${supabaseUrl}/storage/v1${signedPath.startsWith("/") ? "" : "/"}${signedPath}`;
}

/**
 * Permanently delete a file from Supabase Storage.
 */
export async function deleteStorageFile(
  bucket: StorageBucket,
  storageKey: string
): Promise<void> {
  const { supabaseUrl, serviceKey } = getSupabaseConfig();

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
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }
      }
