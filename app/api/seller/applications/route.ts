import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";
import { createHash, randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ApplicationInput = {
  applicantName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  websiteUrl: string;
  socialLinks: Record<string, string>;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
};

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function getText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function parseSocialLinks(
  value: unknown
): { success: true; data: Record<string, string> } | { success: false } {
  if (value === undefined || value === null || value === "") {
    return { success: true, data: {} };
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    return { success: false };
  }

  const input = value as Record<string, unknown>;
  const result: Record<string, string> = {};
  const allowedKeys = ["instagram", "facebook", "youtube", "linkedin", "twitter", "other"];

  for (const key of Object.keys(input)) {
    if (!allowedKeys.includes(key)) return { success: false };

    const url = getText(input[key]);
    if (url.length > 500 || !isValidHttpUrl(url)) return { success: false };
    if (url) result[key] = url;
  }

  return { success: true, data: result };
}

function parseApplication(
  body: unknown
): { success: true; data: ApplicationInput } | { success: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { success: false, message: "Invalid application data." };
  }

  const value = body as Record<string, unknown>;

  if (getText(value.website)) {
    return { success: false, message: "Application could not be submitted." };
  }

  const data: ApplicationInput = {
    applicantName: getText(value.applicantName),
    email: getText(value.email).toLowerCase(),
    phone: getText(value.phone),
    businessName: getText(value.businessName),
    businessType: getText(value.businessType),
    websiteUrl: getText(value.websiteUrl),
    socialLinks: {},
    description: getText(value.description),
    address: getText(value.address),
    city: getText(value.city),
    state: getText(value.state),
    country: getText(value.country) || "India",
  };

  if (data.applicantName.length < 2 || data.applicantName.length > 100) {
    return { success: false, message: "Enter a valid applicant name." };
  }
  if (data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { success: false, message: "Enter a valid email address." };
  }
  if (data.phone.length < 7 || data.phone.length > 25 || !/^[+()\d\s.-]+$/.test(data.phone)) {
    return { success: false, message: "Enter a valid phone number." };
  }
  if (data.businessName.length < 2 || data.businessName.length > 150) {
    return { success: false, message: "Enter a valid business or brand name." };
  }
  if (data.businessType.length > 100) {
    return { success: false, message: "Business type is too long." };
  }
  if (data.websiteUrl.length > 500 || !isValidHttpUrl(data.websiteUrl)) {
    return { success: false, message: "Enter a valid business website URL." };
  }
  if (data.description.length < 30 || data.description.length > 4000) {
    return { success: false, message: "Business description must contain 30 to 4000 characters." };
  }
  if (
    data.address.length > 500 ||
    data.city.length > 100 ||
    data.state.length > 100 ||
    data.country.length > 100
  ) {
    return { success: false, message: "Location information is too long." };
  }

  const socialResult = parseSocialLinks(value.socialLinks);
  if (!socialResult.success) {
    return { success: false, message: "One or more social media URLs are invalid." };
  }

  data.socialLinks = socialResult.data;
  return { success: true, data };
}

async function consumeEmailRateLimit(email: string): Promise<boolean> {
  const emailHash = createHash("sha256").update(email).digest("hex");
  const key = `seller_application_rate_${emailHash}`;
  const now = Math.floor(Date.now() / 1000);
  const windowSeconds = 24 * 60 * 60;

  const rows = await prisma.$queryRaw<Array<{ count: number }>>(
    Prisma.sql`
      INSERT INTO "SiteSetting"
        ("id", "key", "value", "group", "description", "updatedAt")
      VALUES (
        ${randomUUID()},
        ${key},
        ${JSON.stringify({ windowStartedAt: now, count: 1 })},
        'seller-security',
        'Seller application email rate limit',
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("key")
      DO UPDATE SET
        "value" = CASE
          WHEN COALESCE(
            (("SiteSetting"."value"::jsonb ->> 'windowStartedAt')::bigint),
            0
          ) <= ${now - windowSeconds}
          THEN ${JSON.stringify({ windowStartedAt: now, count: 1 })}
          ELSE jsonb_set(
            "SiteSetting"."value"::jsonb,
            '{count}',
            to_jsonb(
              LEAST(
                4,
                COALESCE((("SiteSetting"."value"::jsonb ->> 'count')::int), 0) + 1
              )
            ),
            true
          )::text
        END,
        "updatedAt" = CURRENT_TIMESTAMP
      RETURNING (("value"::jsonb ->> 'count')::int) AS count
    `
  );

  return Number(rows[0]?.count ?? 4) <= 3;
}

export async function POST(request: NextRequest) {
  const session = await getSellerSession();

  if (!session) {
    return json({ success: false, message: "Please sign in with Google before submitting your seller application." }, 401);
  }

  let body: unknown;

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > 20000) {
      return json({ success: false, message: "Application data is too large." }, 413);
    }
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid JSON request." }, 400);
  }

  const parsed = parseApplication(body);
  if (!parsed.success) {
    return json({ success: false, message: parsed.message }, 400);
  }

  const data = parsed.data;
  const authenticatedEmail = String(session.email || "").trim().toLowerCase();

  if (!session.userId || !authenticatedEmail) {
    return json({ success: false, message: "Your Google session is invalid. Please sign in again." }, 401);
  }

  if (data.email !== authenticatedEmail) {
    return json({
      success: false,
      message: "The application email must match the Google account you signed in with.",
    }, 403);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true },
    });

    if (!user || user.email.toLowerCase() !== authenticatedEmail) {
      return json({ success: false, message: "Your account could not be verified. Please sign in again." }, 401);
    }

    const existingApplication = await prisma.sellerApplication.findFirst({
      where: {
        email: authenticatedEmail,
        status: "PENDING",
      },
      select: { id: true },
    });

    if (existingApplication) {
      return json({
        success: false,
        message: "An application with this Google account is already pending review.",
      }, 409);
    }

    const existingProfile = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, status: true },
    });

    if (existingProfile?.status === "APPROVED") {
      return json({ success: false, message: "You already have an approved seller account. Open your Seller Dashboard." }, 409);
    }

    const allowed = await consumeEmailRateLimit(authenticatedEmail);
    if (!allowed) {
      return json({
        success: false,
        message: "You have reached the application limit. Please try again after 24 hours.",
      }, 429);
    }

    const application = await prisma.sellerApplication.create({
      data: {
        userId: user.id,
        applicantName: data.applicantName,
        email: authenticatedEmail,
        phone: data.phone,
        businessName: data.businessName,
        businessType: data.businessType || null,
        websiteUrl: data.websiteUrl || null,
        socialLinks: Object.keys(data.socialLinks).length
          ? (data.socialLinks as Prisma.InputJsonObject)
          : Prisma.JsonNull,
        description: data.description,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        country: data.country,
        status: "PENDING",
      },
      select: {
        id: true,
        applicantName: true,
        businessName: true,
        status: true,
        submittedAt: true,
      },
    });

    return json({
      success: true,
      message: "Your seller application has been submitted successfully. It is waiting for admin review.",
      application,
    }, 201);
  } catch (error) {
    console.error("Seller application submission failed:", error);
    return json({
      success: false,
      message: "Could not submit your application right now. Please try again later.",
    }, 500);
  }
}
