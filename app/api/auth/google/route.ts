import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { prisma } from "@/lib/prisma";
import { createSellerSession } from "@/lib/seller-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const googleClient = new OAuth2Client();

function json(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return json(
        { success: false, message: "Invalid request." },
        400
      );
    }

    const credential = (body as Record<string, unknown>)
      .credential;

    if (
      typeof credential !== "string" ||
      credential.length < 100 ||
      credential.length > 10000
    ) {
      return json(
        { success: false, message: "Google credential is invalid." },
        400
      );
    }

    const clientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      "";

    if (!clientId) {
      console.error("Google Client ID is not configured.");

      return json(
        {
          success: false,
          message: "Google Login is not configured yet.",
        },
        503
      );
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return json(
        {
          success: false,
          message: "Use a Google account with a verified email address.",
        },
        401
      );
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const name =
      (payload.name || payload.given_name || email.split("@")[0])
        .trim()
        .slice(0, 150);

    const userByGoogleId = await prisma.user.findUnique({
      where: { googleId },
    });

    let user;

    if (userByGoogleId) {
      if (userByGoogleId.email.toLowerCase() !== email) {
        return json(
          {
            success: false,
            message: "This Google account is linked to a different email.",
          },
          409
        );
      }

      user = await prisma.user.update({
        where: { id: userByGoogleId.id },
        data: { name },
        select: {
          id: true,
          name: true,
          email: true,
          googleId: true,
        },
      });
    } else {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        if (existingUser.googleId) {
          return json(
            {
              success: false,
              message: "This email is already linked to another Google account.",
            },
            409
          );
        }

        user = await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            googleId,
            name,
          },
          select: {
            id: true,
            name: true,
            email: true,
            googleId: true,
          },
        });
      } else {
        user = await prisma.user.create({
          data: {
            name,
            email,
            googleId,
          },
          select: {
            id: true,
            name: true,
            email: true,
            googleId: true,
          },
        });
      }
    }

    if (!user.googleId) {
      return json(
        {
          success: false,
          message: "Google account verification could not be completed.",
        },
        500
      );
    }

    await createSellerSession({
      id: user.id,
      name: user.name || name,
      email: user.email,
      googleId: user.googleId,
    });

    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        status: true,
        isActive: true,
        isVerified: true,
      },
    });

    return json({
      success: true,
      message: "Google Login successful.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      sellerProfile,
    });
  } catch (error) {
    console.error("Google seller authentication failed:", error);

    return json(
      {
        success: false,
        message: "Google Login failed. Please try again.",
      },
      401
    );
  }
}
