
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createR2PresignedGetUrl } from "@/lib/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "product-media";
const SIGNED_URL_EXPIRES_IN = 60 * 60;

// Keep cached redirects shorter than the signed URL lifetime.
const REDIRECT_CACHE_SECONDS = 50 * 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json(
    { success: false, message: "Image not found." },
    {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !key) {
    throw new Error("Supabase Storage configuration is missing.");
  }

  const parsed = new URL(rawUrl);

  if (parsed.protocol !== "https:") {
    throw new Error("Invalid Supabase URL protocol.");
  }

  return {
    origin: parsed.origin,
    key,
  };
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

function encodeStoragePath(value: string) {
  return value
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

function normalizeSignedUrl(
  value: string,
  origin: string
): string | null {
  try {
    const parsed = new URL(value, `${origin}/storage/v1/`);

    if (
      parsed.origin !== origin ||
      parsed.protocol !== "https:"
    ) {
      return null;
    }

    if (parsed.pathname.startsWith("/storage/v1/")) {
      // Supabase returned a complete Storage API path.
    } else if (parsed.pathname.startsWith("/object/sign/")) {
      parsed.pathname = `/storage/v1${parsed.pathname}`;
    } else {
      return null;
    }

    if (
      !parsed.pathname.startsWith(
        `/storage/v1/object/sign/${BUCKET}/`
      )
    ) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function redirectToImage(url: string) {
  return NextResponse.redirect(url, {
    status: 302,
    headers: {
      "Cache-Control":
        `public, max-age=${REDIRECT_CACHE_SECONDS}, ` +
        `s-maxage=${REDIRECT_CACHE_SECONDS}, ` +
        "stale-while-revalidate=60",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function getSafeExternalImageUrl(value: string) {
  try {
    const parsed = new URL(value);

    if (
      !["https:", "http:"].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (
      !id ||
      id.length > 100 ||
      !/^[a-zA-Z0-9_-]+$/.test(id)
    ) {
      return notFound();
    }

    const publicProductFilter = {
      publishStatus: "published" as const,
      isVisible: true,
    };

    const media = await prisma.mediaAsset.findFirst({
      where: {
        id,
        mediaType: "IMAGE",
                        OR: [
          {
            logoProducts: {
              some: publicProductFilter,
            },
          },
          {
            productLinks: {
              some: {
                product: publicProductFilter,
              },
            },
          },
          {
            fashionColorImages: {
              some: {
                product: publicProductFilter,
              },
            },
          },
          {
            fashionGetups: {
              some: {
                isActive: true,
              },
            },
          },
        ],
      },
      select: {
        id: true,
        fileUrl: true,
        storageKey: true,
        folder: true,
        mimeType: true,
      },
    });

    if (!media) {
      return notFound();
    }

    if (
      media.mimeType &&
      !media.mimeType.toLowerCase().startsWith("image/")
    ) {
      return notFound();
    }

    // Cloudflare R2 image delivery.
    if (
      media.folder === BUCKET &&
      media.storageKey &&
      isValidR2MediaKey(media.storageKey)
    ) {
      const signedUrl = await createR2PresignedGetUrl(
        media.storageKey,
        SIGNED_URL_EXPIRES_IN
      );

      return redirectToImage(signedUrl);
    }

    // Legacy Supabase image delivery.
    if (
      media.folder === BUCKET &&
      media.storageKey &&
      isValidSupabaseStorageKey(media.storageKey)
    ) {
      const { origin, key } = getSupabaseConfig();

      const endpoint =
        `${origin}/storage/v1/object/sign/` +
        `${BUCKET}/${encodeStoragePath(media.storageKey)}`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expiresIn: SIGNED_URL_EXPIRES_IN,
        }),
        cache: "no-store",
        redirect: "error",
      });

      if (!response.ok) {
        console.error(
          "Public media signing failed:",
          response.status
        );

        return NextResponse.json(
          {
            success: false,
            message: "Image is temporarily unavailable.",
          },
          {
            status: 502,
            headers: { "Cache-Control": "no-store" },
          }
        );
      }

      const result: unknown = await response
        .json()
        .catch(() => null);

      if (!result || typeof result !== "object") {
        return notFound();
      }

      const data = result as Record<string, unknown>;

      const signedPath =
        typeof data.signedURL === "string"
          ? data.signedURL
          : typeof data.signedUrl === "string"
            ? data.signedUrl
            : "";

      if (!signedPath) {
        return notFound();
      }

      const signedUrl = normalizeSignedUrl(
        signedPath,
        origin
      );

      if (!signedUrl) {
        console.error(
          "Supabase returned an invalid signed image URL."
        );

        return notFound();
      }

      return redirectToImage(signedUrl);
    }

    // Backward compatibility for previously stored external images.
    if (!media.storageKey) {
      const externalUrl = getSafeExternalImageUrl(
        media.fileUrl
      );

      if (externalUrl) {
        return redirectToImage(externalUrl);
      }
    }

    return notFound();
  } catch (error) {
    console.error("Public media route failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Image could not be loaded.",
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
