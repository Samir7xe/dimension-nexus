
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: "Seller Fashion image uploads are no longer available.",
    },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
