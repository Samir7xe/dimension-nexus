import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function unavailable() {
  return NextResponse.json(
    {
      success: false,
      message: "Seller account management is no longer available.",
    },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

export async function GET() {
  return unavailable();
}

export async function PATCH() {
  return unavailable();
}
