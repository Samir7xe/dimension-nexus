
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

function parseLimit(value: string | null) {
  if (!value) return 20;

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return 20;
  }

  return Math.min(parsed, 50);
}

function createVersionDownloadUrl(
  slug: string,
  versionId: string
) {
  return (
    `/api/products/${encodeURIComponent(slug)}/download` +
    `?versionId=${encodeURIComponent(versionId)}`
  );
}

/**
 * GET /api/products/[slug]/versions
 *
 * Returns public APK version history.
 * Only published versions of visible products are exposed.
 * Private Storage Keys and internal file paths are never returned.
 */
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
    return jsonError("Invalid product slug.");
  }

  const limit = parseLimit(
    request.nextUrl.searchParams.get("limit")
  );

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
        slug: true,
        type: true,
        packageName: true,
      },
    });

    if (!product) {
      return jsonError("Product not found.", 404);
    }

    if (product.type !== "ANDROID_APK") {
      return jsonError(
        "Version history is available only for Android APK products.",
        409
      );
    }

    const versionWhere = {
      productId: product.id,
      status: "published" as const,
      publishedAt: {
        not: null,
      },
    };

    const [versions, totalVersions] = await Promise.all([
      prisma.productApkVersion.findMany({
        where: versionWhere,
        select: {
          id: true,
          versionName: true,
          versionCode: true,
          packageName: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          releaseNotes: true,
          minSupportedVersionCode: true,
          isLatest: true,
          forceUpdate: true,
          publishedAt: true,
          downloadCount: true,
        },
        orderBy: [
          {
            isLatest: "desc",
          },
          {
            versionCode: "desc",
          },
          {
            publishedAt: "desc",
          },
        ],
        take: limit,
      }),

      prisma.productApkVersion.count({
        where: versionWhere,
      }),
    ]);

    const latestVersion =
      versions.find((version) => version.isLatest) ??
      versions[0] ??
      null;

    const serializedVersions = versions.map((version) => ({
      id: version.id,
      versionName: version.versionName,
      versionCode: version.versionCode,
      packageName: version.packageName,
      fileName: version.fileName,
      mimeType: version.mimeType,
      fileSize: version.fileSize?.toString() ?? null,
      releaseNotes: version.releaseNotes,
      minSupportedVersionCode:
        version.minSupportedVersionCode,
      isLatest: version.isLatest,
      forceUpdate: version.forceUpdate,
      publishedAt: version.publishedAt?.toISOString() ?? null,
      downloadCount: version.downloadCount,

      // Each history entry downloads its own published version.
      downloadUrl: createVersionDownloadUrl(
        product.slug,
        version.id
      ),
    }));

    return NextResponse.json(
      {
        success: true,
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          type: product.type,
          packageName:
            latestVersion?.packageName ??
            product.packageName,
        },

        latestVersion: latestVersion
          ? {
              id: latestVersion.id,
              versionName: latestVersion.versionName,
              versionCode: latestVersion.versionCode,
              forceUpdate: latestVersion.forceUpdate,
              minSupportedVersionCode:
                latestVersion.minSupportedVersionCode,
              publishedAt:
                latestVersion.publishedAt?.toISOString() ?? null,

              downloadUrl: createVersionDownloadUrl(
                product.slug,
                latestVersion.id
              ),
            }
          : null,

        totalVersions,
        returnedVersions: serializedVersions.length,
        hasMore: totalVersions > serializedVersions.length,
        versions: serializedVersions,
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Public APK version history failed:", error);

    return jsonError(
      "Could not load APK version history.",
      500
    );
  }
}
