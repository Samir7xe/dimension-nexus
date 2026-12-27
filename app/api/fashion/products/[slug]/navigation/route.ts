
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const currentProduct = await prisma.product.findFirst({
      where: {
        slug,
        publishStatus: "published",
        isVisible: true,
        type: "FASHION",
      },
      select: {
        id: true,
        categoryId: true,
        subcategoryId: true,
      },
    });

    if (!currentProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Fashion product not found.",
        },
        { status: 404 }
      );
    }

    if (!currentProduct.categoryId) {
      return NextResponse.json({
        success: true,
        current: currentProduct,
        products: [],
      });
    }

    const products = await prisma.product.findMany({
      where: {
        type: "FASHION",
        publishStatus: "published",
        isVisible: true,
        categoryId: currentProduct.categoryId,
        id: {
          not: currentProduct.id,
        },
      },
      select: {
        id: true,
        slug: true,
        subcategoryId: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        current: currentProduct,
        products,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error(
      "Fashion product navigation error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load related fashion products.",
      },
      { status: 500 }
    );
  }
}
