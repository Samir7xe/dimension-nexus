import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { testDatabaseConnection } from "@/lib/db-test";

export const runtime = "nodejs";

const COOKIE = "dimension_admin_session";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  const result = await testDatabaseConnection();

  return NextResponse.json(result, {
    status: result.success ? 200 : 503,
  });
}
