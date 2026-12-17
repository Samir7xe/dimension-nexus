
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unavailable() {
  return NextResponse.json(
    {
      success: false,
      message: "Seller product management is no longer available.",
    },
    {
      status: 410,
      headers: {
        "Cache-Control": "no-store, max-age=0",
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

export async function DELETE() {
  return unavailable();
}
