import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        publishStatus: "published",
        isVisible: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        shortDescription: true,
        type: true,
        isFeatured: true,
        displayOrder: true,
        priority: true,

        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        subcategory: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        logo: {
          select: {
            id: true,
            name: true,
            fileUrl: true,
            mimeType: true,
            mediaType: true,
            altText: true,
          },
        },

        downloadConfig: {
          select: {
            mode: true,
            apkUrl: true,
            playStoreUrl: true,
            comingSoonMessage: true,
            isEnabled: true,
          },
        },
      },

      orderBy: [
        { displayOrder: "asc" },
        { priority: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],

      take: 500,
    });

    return NextResponse.json(
      {
        success: true,
        count: products.length,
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
    console.error("Public products API failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Products could not be loaded.",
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
