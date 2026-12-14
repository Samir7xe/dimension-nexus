
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function safeUrl(value: string): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const session = await getSellerSession();

  if (!session) {
    return json({
      success: false,
      message: "Please sign in with Google or Facebook first.",
    }, 401);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid request body." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ success: false, message: "Invalid application data." }, 400);
  }

  const data = body as Record<string, unknown>;

  if (clean(data.website, 300)) {
    return json({
      success: true,
      message: "Your application has been received.",
    }, 201);
  }

  const applicantName = clean(data.applicantName, 100);
  const email = clean(data.email, 254).toLowerCase();
  const phone = clean(data.phone, 25);
  const businessName = clean(data.businessName, 150);
  const businessType = clean(data.businessType, 100);
  const websiteInput = clean(data.websiteUrl, 500);
  const description = clean(data.description, 4000);
  const address = clean(data.address, 500);
  const city = clean(data.city, 100);
  const state = clean(data.state, 100);
  const country = clean(data.country, 100) || "India";

  if (applicantName.length < 2 || businessName.length < 2) {
    return json({
      success: false,
      message: "Applicant name and business name must contain at least 2 characters.",
    }, 400);
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email !== session.email.toLowerCase()
  ) {
    return json({
      success: false,
      message: "Application email must match your verified account email.",
    }, 400);
  }

  if (phone.length < 7) {
    return json({ success: false, message: "Enter a valid business contact phone number." }, 400);
  }

  if (description.length < 30) {
    return json({
      success: false,
      message: "Business description must contain at least 30 characters.",
    }, 400);
  }

  const websiteUrl = websiteInput ? safeUrl(websiteInput) : null;

  if (websiteInput && !websiteUrl) {
    return json({ success: false, message: "Enter a valid business website URL." }, 400);
  }

  const socialInput =
    data.socialLinks &&
    typeof data.socialLinks === "object" &&
    !Array.isArray(data.socialLinks)
      ? data.socialLinks as Record<string, unknown>
      : {};

  const socialLinks: Record<string, string> = {};

  for (const key of ["instagram", "facebook", "youtube"]) {
    const raw = clean(socialInput[key], 500);
    if (!raw) continue;

    const url = safeUrl(raw);

    if (!url) {
      return json({ success: false, message: `Invalid ${key} URL.` }, 400);
    }

    socialLinks[key] = url;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        googleId: true,
        facebookId: true,
      },
    });

    const linkedProviderId =
      session.provider === "facebook"
        ? user?.facebookId
        : user?.googleId;

    if (
      !user ||
      !linkedProviderId ||
      linkedProviderId !== session.providerId ||
      user.email.toLowerCase() !== session.email.toLowerCase()
    ) {
      return json({
        success: false,
        message: "Your login session is invalid. Please sign in again.",
      }, 401);
    }

    const profile = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
      select: { status: true },
    });

    if (profile?.status === "APPROVED") {
      return json({
        success: false,
        message: "Your seller account is already approved.",
      }, 409);
    }

    const existing = await prisma.sellerApplication.findFirst({
      where: {
        userId: user.id,
        status: { in: ["PENDING", "APPROVED"] },
      },
      orderBy: { submittedAt: "desc" },
      select: { id: true, status: true },
    });

    if (existing) {
      return json({
        success: false,
        message: existing.status === "PENDING"
          ? "You already have an application awaiting review."
          : "Your application has already been approved.",
        applicationId: existing.id,
      }, 409);
    }

    const application = await prisma.sellerApplication.create({
      data: {
        userId: user.id,
        applicantName,
        email: user.email.toLowerCase(),
        phone,
        businessName,
        businessType: businessType || null,
        websiteUrl,
        socialLinks: Object.keys(socialLinks).length ? socialLinks : undefined,
        description,
        address: address || null,
        city: city || null,
        state: state || null,
        country,
        status: "PENDING",
      },
      select: {
        id: true,
        businessName: true,
        status: true,
        submittedAt: true,
      },
    });

    return json({
      success: true,
      message: "Your seller application has been submitted successfully and is awaiting admin review.",
      application,
    }, 201);
  } catch (error) {
    console.error("Seller application submission failed:", error);

    return json({
      success: false,
      message: "Could not submit your application. Please try again.",
    }, 500);
  }
}
