
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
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
):
  | { success: true; data: Record<string, string> }
  | { success: false } {
  if (value === undefined || value === null || value === "") {
    return { success: true, data: {} };
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    return { success: false };
  }

  const input = value as Record<string, unknown>;
  const result: Record<string, string> = {};
  const allowedKeys = [
    "instagram",
    "facebook",
    "youtube",
    "linkedin",
    "twitter",
    "other",
  ];

  for (const key of Object.keys(input)) {
    if (!allowedKeys.includes(key)) {
      return { success: false };
    }

    const url = getText(input[key]);

    if (url.length > 500 || !isValidHttpUrl(url)) {
      return { success: false };
    }

    if (url) result[key] = url;
  }

  return { success: true, data: result };
}

function parseApplication(
  body: unknown
):
  | { success: true; data: ApplicationInput }
  | { success: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { success: false, message: "Invalid application data." };
  }

  const value = body as Record<string, unknown>;

  if (getText(value.website)) {
    return {
      success: false,
      message: "Application could not be submitted.",
    };
  }

  const applicantName = getText(value.applicantName);
  const email = getText(value.email).toLowerCase();
  const phone = getText(value.phone);
  const businessName = getText(value.businessName);
  const businessType = getText(value.businessType);
  const websiteUrl = getText(value.websiteUrl);
  const description = getText(value.description);
  const address = getText(value.address);
  const city = getText(value.city);
  const state = getText(value.state);
  const country = getText(value.country) || "India";

  if (applicantName.length < 2 || applicantName.length > 100) {
    return { success: false, message: "Enter a valid applicant name." };
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return { success: false, message: "Enter a valid email address." };
  }

  if (
    phone.length < 7 ||
    phone.length > 25 ||
    !/^[+()\d\s.-]+$/.test(phone)
  ) {
    return { success: false, message: "Enter a valid phone number." };
  }

  if (businessName.length < 2 || businessName.length > 150) {
    return {
      success: false,
      message: "Enter a valid business or brand name.",
    };
  }

  if (businessType.length > 100) {
    return { success: false, message: "Business type is too long." };
  }

  if (websiteUrl.length > 500 || !isValidHttpUrl(websiteUrl)) {
    return {
      success: false,
      message: "Enter a valid business website URL.",
    };
  }

  if (description.length < 30 || description.length > 4000) {
    return {
      success: false,
      message: "Business description must contain 30 to 4000 characters.",
    };
  }

  if (
    address.length > 500 ||
    city.length > 100 ||
    state.length > 100 ||
    country.length > 100
  ) {
    return {
      success: false,
      message: "Location information is too long.",
    };
  }

  const socialResult = parseSocialLinks(value.socialLinks);

  if (!socialResult.success) {
    return {
      success: false,
      message: "One or more social media URLs are invalid.",
    };
  }

  return {
    success: true,
    data: {
      applicantName,
      email,
      phone,
      businessName,
      businessType,
      websiteUrl,
      socialLinks: socialResult.data,
      description,
      address,
      city,
      state,
      country,
    },
  };
}

async function consumeEmailRateLimit(email: string): Promise<boolean> {
  const emailHash = createHash("sha256")
    .update(email)
    .digest("hex");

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
                COALESCE(
                  (("SiteSetting"."value"::jsonb ->> 'count')::int),
                  0
                ) + 1
              )
            ),
            true
          )::text
        END,
        "updatedAt" = CURRENT_TIMESTAMP
      RETURNING
        (("value"::jsonb ->> 'count')::int) AS count
    `
  );

  return Number(rows[0]?.count ?? 4) <= 3;
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    const contentLength = Number(
      request.headers.get("content-length") || 0
    );

    if (Number.isFinite(contentLength) && contentLength > 20000) {
      return json(
        { success: false, message: "Application data is too large." },
        413
      );
    }

    body = await request.json();
  } catch {
    return json(
      { success: false, message: "Invalid JSON request." },
      400
    );
  }

  const parsed = parseApplication(body);

  if (!parsed.success) {
    return json({ success: false, message: parsed.message }, 400);
  }

  const data = parsed.data;

  try {
    const existingApplication = await prisma.sellerApplication.findFirst({
      where: {
        email: data.email,
        status: "PENDING",
      },
      select: { id: true },
    });

    if (existingApplication) {
      return json(
        {
          success: false,
          message:
            "An application with this email is already pending review.",
        },
        409
      );
    }

    const allowed = await consumeEmailRateLimit(data.email);

    if (!allowed) {
      return json(
        {
          success: false,
          message:
            "You have reached the application limit. Please try again after 24 hours.",
        },
        429
      );
    }

    const application = await prisma.sellerApplication.create({
      data: {
        applicantName: data.applicantName,
        email: data.email,
        phone: data.phone,
        businessName: data.businessName,
        businessType: data.businessType || null,
        websiteUrl: data.websiteUrl || null,
        socialLinks:
          Object.keys(data.socialLinks).length > 0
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

    return json(
      {
        success: true,
        message:
          "Your seller application has been submitted successfully. It is waiting for admin review.",
        application,
      },
      201
    );
  } catch (error) {
    console.error("Seller application submission failed:", error);

    return json(
      {
        success: false,
        message:
          "Could not submit your application right now. Please try again later.",
      },
      500
    );
  }
}
