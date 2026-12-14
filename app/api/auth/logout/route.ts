import { NextResponse } from "next/server";
import { clearSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await clearSellerSession();

    return NextResponse.json(
      {
        success: true,
        message: "Seller logged out successfully.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Seller logout failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not log out. Please try again.",
      },
      { status: 500 }
    );
  }
}
