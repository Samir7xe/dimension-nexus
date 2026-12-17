
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      message: "Seller category access is no longer available.",
    },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
