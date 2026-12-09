import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer)
  );
}

async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";
  return Boolean(secret && verifyToken(token, secret));
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ success: true, products });
  } catch (error) {
    console.error("Admin product list failed:", error);
    return NextResponse.json(
      { success: false, message: "Could not load products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, message: "Invalid product data" },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const slug = typeof data.slug === "string"
    ? data.slug.trim().toLowerCase()
    : "";
  const description = typeof data.description === "string"
    ? data.description.trim()
    : "";

  if (!name || name.length > 120) {
    return NextResponse.json(
      { success: false, message: "Name is required (maximum 120 characters)" },
      { status: 400 }
    );
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 140) {
    return NextResponse.json(
      { success: false, message: "Invalid slug" },
      { status: 400 }
    );
  }

  if (description.length > 2000) {
    return NextResponse.json(
      { success: false, message: "Description is too long" },
      { status: 400 }
    );
  }

  try {
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description: description || null,
        status: "draft",
      },
    });

    return NextResponse.json(
      { success: true, product },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin product creation failed:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Could not create product. Check whether the slug already exists."
      },
      { status: 409 }
    );
  }
        }
