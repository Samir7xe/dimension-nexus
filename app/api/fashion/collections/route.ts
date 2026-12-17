
import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const STORAGE_BUCKET = "product-media";

type SignedUrlCache = Map<string, Promise<string | null>>;

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidStorageKey(value: string) {
  return /^(image|video)\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{1,10}$/i.test(
    value
  );
}

async function requestSignedReadUrl(storageKey: string) {
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!baseUrl || !serviceKey || !isValidStorageKey(storageKey)) {
    return null;
  }

  try {
    const encodedPath = storageKey
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");

    const response = await fetch(
      `${baseUrl}/storage/v1/object/sign/${STORAGE_BUCKET}/${encodedPath}`,
      {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expiresIn: 3600 }),
        cache: "no-store",
      }
    );

    if (!response.ok) return null;

    const result = await response.json();

    const signedPath =
      typeof result.signedURL === "string"
        ? result.signedURL
        : typeof result.signedUrl === "string"
          ? result.signedUrl
          : "";

    if (!signedPath) return null;

    if (isSafeHttpUrl(signedPath)) return signedPath;

    if (signedPath.startsWith("/storage/v1/")) {
      return `${baseUrl}${signedPath}`;
    }

    if (signedPath.startsWith("/")) {
      return `${baseUrl}/storage/v1${signedPath}`;
    }

    return null;
  } catch (error) {
    console.error("Fashion image signing failed:", error);
    return null;
  }
}

async function createSignedReadUrl(
  storageKey: string,
  cache: SignedUrlCache
) {
  if (!isValidStorageKey(storageKey)) return null;

  const cachedRequest = cache.get(storageKey);

  if (cachedRequest) {
    return cachedRequest;
  }

  const request = requestSignedReadUrl(storageKey);

  cache.set(storageKey, request);

  return request;
}

async function getImageUrl(
  image: {
    fileUrl: string;
    storageKey: string | null;
    folder: string | null;
  } | null,
  cache: SignedUrlCache
) {
  if (!image) return null;

  if (image.folder === STORAGE_BUCKET && image.storageKey) {
    return createSignedReadUrl(image.storageKey, cache);
  }

  return isSafeHttpUrl(image.fileUrl) ? image.fileUrl : null;
}

const PUBLIC_PRODUCT_FILTER: Prisma.ProductWhereInput = {
  publishStatus: "published",
  isVisible: true,
  category: {
    is: {
      slug: "fashion",
      isVisible: true,
    },
  },
};

const PUBLIC_PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  type: true,
  displayOrder: true,
  fashionAffiliateUrl: true,
  sellingPrice: true,
  originalPrice: true,
  currency: true,
  logo: {
    select: {
      fileUrl: true,
      storageKey: true,
      folder: true,
      altText: true,
    },
  },
  mediaItems: {
    orderBy: {
      displayOrder: "asc",
    },
    take: 5,
    select: {
      media: {
        select: {
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
    },
  },
  fashionColorImages: {
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      colorName: true,
      displayOrder: true,
      media: {
        select: {
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

type PublicFashionProduct = Prisma.ProductGetPayload<{
  select: typeof PUBLIC_PRODUCT_SELECT;
}>;

async function serializeProduct(
  product: PublicFashionProduct,
  displayOrder: number,
  signedUrlCache: SignedUrlCache
) {
  const logoUrl = await getImageUrl(
    product.logo,
    signedUrlCache
  );

  const gallery = await Promise.all(
    product.mediaItems.map(async (mediaItem) => ({
      fileUrl: await getImageUrl(
        mediaItem.media,
        signedUrlCache
      ),
      altText: mediaItem.media.altText,
    }))
  );

  const colorGallery = await Promise.all(
    product.fashionColorImages.map(async (colorImage) => ({
      id: colorImage.id,
      colorName: colorImage.colorName,
      displayOrder: colorImage.displayOrder,
      fileUrl: await getImageUrl(
        colorImage.media,
        signedUrlCache
      ),
      altText:
        colorImage.media.altText ||
        `${product.name} - ${colorImage.colorName}`,
    }))
  );

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    type: product.type,
    shopUrl: product.fashionAffiliateUrl || null,

    sellingPrice:
      product.sellingPrice === null
        ? null
        : Number(product.sellingPrice),

    originalPrice:
      product.originalPrice === null
        ? null
        : Number(product.originalPrice),

    currency: product.currency || "INR",

    image: logoUrl,
    imageAlt: product.logo?.altText || product.name,

    gallery: gallery.filter(
      (item): item is {
        fileUrl: string;
        altText: string | null;
      } => item.fileUrl !== null
    ),

    colorGallery: colorGallery.filter(
      (item): item is {
        id: string;
        colorName: string;
        displayOrder: number;
        fileUrl: string;
        altText: string;
      } => item.fileUrl !== null
    ),

    displayOrder,
  };
}

export async function GET() {
  try {
    const signedUrlCache: SignedUrlCache = new Map();

    const [collections, allProducts] = await Promise.all([
      prisma.fashionCollection.findMany({
        where: {
          isActive: true,
          products: {
            some: {
              product: {
                is: PUBLIC_PRODUCT_FILTER,
              },
            },
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          displayOrder: true,
          products: {
            where: {
              product: {
                is: PUBLIC_PRODUCT_FILTER,
              },
            },
            select: {
              displayOrder: true,
              product: {
                select: PUBLIC_PRODUCT_SELECT,
              },
            },
            orderBy: [
              { displayOrder: "asc" },
              { createdAt: "asc" },
            ],
          },
        },
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),

      prisma.product.findMany({
        where: PUBLIC_PRODUCT_FILTER,
        select: PUBLIC_PRODUCT_SELECT,
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),
    ]);

    const result = await Promise.all(
      collections.map(async (collection) => {
        const products = await Promise.all(
          collection.products.map((item) =>
            serializeProduct(
              item.product,
              item.displayOrder,
              signedUrlCache
            )
          )
        );

        return {
          id: collection.id,
          name: collection.name,
          slug: collection.slug,
          description: collection.description,
          displayOrder: collection.displayOrder,
          products,
        };
      })
    );

    const products = await Promise.all(
      allProducts.map((product) =>
        serializeProduct(
          product,
          product.displayOrder,
          signedUrlCache
        )
      )
    );

    return NextResponse.json(
      {
        success: true,
        collections: result,
        products,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Public Fashion collections API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Fashion products could not be loaded.",
        collections: [],
        products: [],
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
