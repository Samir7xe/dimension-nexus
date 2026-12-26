
import type { Metadata } from "next";
import ProductsPageClient, {
  type ProductsPageImage,
  type ProductsPageProduct,
} from "@/components/ProductsPageClient";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Digital Products & Applications | DIMENSION NEXUS",
  description:
    "Explore Android applications, websites, online tools and digital products from DIMENSION NEXUS.",
  alternates: {
    canonical: "/products",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const dynamic = "force-dynamic";

type PublicMediaAsset = {
  id: string;
  fileUrl: string;
  storageKey: string | null;
  folder: string | null;
  altText: string | null;
  mediaType: string;
};

function getPublicAssetUrl(
  asset: PublicMediaAsset
): string {
  if (asset.mediaType !== "IMAGE") {
    return "";
  }

  if (
    asset.folder === "product-media" &&
    asset.storageKey
  ) {
    return `/api/media/${encodeURIComponent(asset.id)}`;
  }

  if (!asset.storageKey && asset.fileUrl) {
    try {
      const url = new URL(asset.fileUrl);

      if (
        (url.protocol === "https:" ||
          url.protocol === "http:") &&
        !url.username &&
        !url.password
      ) {
        return asset.fileUrl;
      }
    } catch {
      return "";
    }
  }

  return "";
}

export default async function ProductsPage() {
  let products: ProductsPageProduct[] = [];
  let dataError = false;

  try {
    const databaseProducts = await prisma.product.findMany({
      where: {
        publishStatus: "published",
        isVisible: true,
        type: {
          in: [
            "ANDROID_APK",
            "PLAY_STORE_APP",
            "WEBSITE",
            "WEB_APP",
            "ONLINE_TOOL",
            "DIGITAL_PRODUCT",
          ],
        },
      },

      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        description: true,
        shortDescription: true,
        sellingPrice: true,
        originalPrice: true,
        currency: true,

        logo: {
          select: {
            id: true,
            fileUrl: true,
            storageKey: true,
            folder: true,
            altText: true,
            mediaType: true,
          },
        },

        mediaItems: {
          orderBy: {
            displayOrder: "asc",
          },

          select: {
            id: true,
            displayOrder: true,

            media: {
              select: {
                id: true,
                fileUrl: true,
                storageKey: true,
                folder: true,
                altText: true,
                mediaType: true,
              },
            },
          },
        },
      },

      orderBy: [
        { displayOrder: "asc" },
        { priority: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
    });

    products = databaseProducts.map((product) => {
      let logo: ProductsPageImage | null = null;

      if (product.logo) {
        const fileUrl = getPublicAssetUrl(
          product.logo
        );

        if (fileUrl) {
          logo = {
            id: product.logo.id,
            fileUrl,
            altText: product.logo.altText,
            mediaType: product.logo.mediaType,
          };
        }
      }

      const mediaItems = product.mediaItems
        .map((item) => {
          const fileUrl = getPublicAssetUrl(
            item.media
          );

          if (!fileUrl) {
            return null;
          }

          return {
            id: item.id,
            displayOrder: item.displayOrder,
            media: {
              id: item.media.id,
              fileUrl,
              altText: item.media.altText,
              mediaType: item.media.mediaType,
            },
          };
        })
        .filter(
          (
            item
          ): item is NonNullable<typeof item> =>
            item !== null
        );

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        type: product.type,
        description: product.description,
        shortDescription: product.shortDescription,
        sellingPrice:
          product.sellingPrice?.toString() ?? null,
        originalPrice:
          product.originalPrice?.toString() ?? null,
        currency: product.currency,
        logo,
        mediaItems,
      };
    });
  } catch (error) {
    console.error(
      "Public digital products database loading failed:",
      error
    );

    dataError = true;
  }

  return (
    <ProductsPageClient
      products={products}
      dataError={dataError}
    />
  );
}
