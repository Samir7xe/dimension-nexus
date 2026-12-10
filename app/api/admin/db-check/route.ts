
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { testDatabaseConnection } from "@/lib/db-test";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const result = await testDatabaseConnection();

    return NextResponse.json(result, {
      status: result.success ? 200 : 503,
    });
  } catch (error) {
    console.error("Admin database check failed:", error);

    return NextResponse.json(
      { success: false, message: "Database connection check failed" },
      { status: 503 }
    );
  }
}
