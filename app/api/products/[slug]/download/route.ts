
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSignedStorageUrl } from "@/lib/supabase-storage";
import { createR2PresignedGetUrl } from "@/lib/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const APK_BUCKET = "product-apks";
const SIGNED_URL_EXPIRY = 60 * 60;

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function hashIp(ip: string | null) {
  if (!ip) return null;

  return createHash("sha256")
    .update(ip)
    .digest("hex");
}

function isR2StorageKey(storageKey: string) {
  return storageKey.startsWith("apk/r2/");
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;

  if (
    !slug ||
    slug.length > 140 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    return jsonError("Invalid product slug.", 400);
  }

  const requestedVersionId =
    request.nextUrl.searchParams.get("versionId")?.trim() || null;

  if (
    requestedVersionId &&
    (requestedVersionId.length > 100 ||
      !/^[a-zA-Z0-9_-]+$/.test(requestedVersionId))
  ) {
    return jsonError("Invalid APK version identifier.", 400);
  }

  try {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        downloadConfig: {
          select: {
            mode: true,
            apkUrl: true,
            playStoreUrl: true,
            isEnabled: true,
          },
        },
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    const config = product.downloadConfig;

    if (config && !config.isEnabled) {
      return jsonError("Downloads are currently disabled.", 403);
    }

    let destinationUrl: string | null = null;
    let eventType: "APK_DOWNLOAD" | "PLAY_STORE_CLICK" | null = null;
    let versionId: string | null = null;

    if (product.type === "ANDROID_APK") {
      let selectedVersion = null;

      if (requestedVersionId) {
        selectedVersion = await prisma.productApkVersion.findFirst({
          where: {
            id: requestedVersionId,
            productId: product.id,
            status: "published",
            publishedAt: {
              not: null,
            },
          },
          select: {
            id: true,
            storageKey: true,
          },
        });

        if (!selectedVersion) {
          return jsonError(
            "The requested APK version is not available.",
            404
          );
        }
      } else {
        selectedVersion = await prisma.productApkVersion.findFirst({
          where: {
            productId: product.id,
            status: "published",
            publishedAt: {
              not: null,
            },
          },
          orderBy: [
            { isLatest: "desc" },
            { versionCode: "desc" },
            { publishedAt: "desc" },
          ],
          select: {
            id: true,
            storageKey: true,
          },
        });
      }

      if (selectedVersion) {
        if (isR2StorageKey(selectedVersion.storageKey)) {
          destinationUrl = await createR2PresignedGetUrl(
            selectedVersion.storageKey,
            SIGNED_URL_EXPIRY
          );
        } else {
          destinationUrl = await createSignedStorageUrl(
            APK_BUCKET,
            selectedVersion.storageKey,
            SIGNED_URL_EXPIRY
          );
        }

        versionId = selectedVersion.id;
      } else if (!requestedVersionId && config?.mode === "APK") {
        destinationUrl = safeExternalUrl(config.apkUrl);
      }

      eventType = "APK_DOWNLOAD";
    } else if (
      product.type === "PLAY_STORE_APP" ||
      config?.mode === "PLAY_STORE"
    ) {
      if (requestedVersionId) {
        return jsonError(
          "Version selection is available only for APK products.",
          409
        );
      }

      if (config?.mode !== "PLAY_STORE") {
        return jsonError("Play Store download is not configured.", 409);
      }

      destinationUrl = safeExternalUrl(config.playStoreUrl);
      eventType = "PLAY_STORE_CLICK";
    } else {
      return jsonError(
        "This product does not have a downloadable file.",
        409
      );
    }

    if (!destinationUrl) {
      return jsonError(
        "Download is not currently available.",
        404
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");

    const clientIp = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : null;

    const visitorId =
      request.nextUrl.searchParams
        .get("visitorId")
        ?.trim()
        .slice(0, 100) || null;

    const userAgent =
      request.headers.get("user-agent")?.slice(0, 500) || null;

    const referrer =
      request.headers.get("referer")?.slice(0, 1000) || null;

    if (eventType) {
      await prisma.$transaction(async (tx) => {
        await tx.downloadEvent.create({
          data: {
            productId: product.id,
            eventType,
            visitorId,
            ipHash: hashIp(clientIp),
            userAgent,
            referrer,
          },
        });

        if (versionId) {
          await tx.productApkVersion.update({
            where: { id: versionId },
            data: {
              downloadCount: {
                increment: 1,
              },
            },
          });
        }
      });
    }

    return NextResponse.redirect(destinationUrl, {
      status: 302,
      headers: {
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    console.error("Product download failed:", error);

    return jsonError(
      "Download could not be started. Please try again later.",
      500
    );
  }
}
