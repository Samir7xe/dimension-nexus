import "server-only";

import { cookies } from "next/headers";
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "dimension_nexus_seller_session_v1";
const SESSION_DURATION = 60 * 60 * 24 * 30;

export type SellerAuthProvider = "google" | "facebook";

export type SellerSession = {
  userId: string;
  email: string;
  name: string;
  provider: SellerAuthProvider;
  providerId: string;
  googleId?: string;
  facebookId?: string;
  issuedAt: number;
  expiresAt: number;
};

type SellerSessionUser = {
  id: string;
  email: string;
  name: string;
  provider?: SellerAuthProvider;
  providerId?: string;
  googleId?: string;
  facebookId?: string;
};

function getSecret(): string {
  const secret = process.env.SELLER_SESSION_SECRET || "";

  if (secret.length < 32) {
    throw new Error(
      "SELLER_SESSION_SECRET must contain at least 32 characters."
    );
  }

  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

function createToken(session: SellerSession): string {
  const payload = Buffer.from(
    JSON.stringify(session)
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string): SellerSession | null {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) return null;

    const [payload, signature] = parts;

    if (!payload || !signature) return null;

    const expected = Buffer.from(sign(payload));
    const received = Buffer.from(signature);

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Record<string, unknown>;

    if (
      typeof parsed.userId !== "string" ||
      !parsed.userId ||
      typeof parsed.email !== "string" ||
      !parsed.email ||
      typeof parsed.name !== "string" ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }

    // Backward compatibility for existing Google sessions.
    const provider: SellerAuthProvider =
      parsed.provider === "facebook" ? "facebook" : "google";

    const providerId =
      typeof parsed.providerId === "string"
        ? parsed.providerId
        : typeof parsed.googleId === "string"
          ? parsed.googleId
          : "";

    if (!providerId) return null;

    if (
      provider !== "google" &&
      provider !== "facebook"
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      parsed.issuedAt > now ||
      parsed.expiresAt <= now ||
      parsed.expiresAt - parsed.issuedAt !== SESSION_DURATION
    ) {
      return null;
    }

    return {
      userId: parsed.userId,
      email: parsed.email.toLowerCase(),
      name: parsed.name,
      provider,
      providerId,
      ...(provider === "google"
        ? { googleId: providerId }
        : { facebookId: providerId }),
      issuedAt: parsed.issuedAt,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export async function createSellerSession(
  user: SellerSessionUser
): Promise<void> {
  const email = user.email.trim().toLowerCase();

  const provider: SellerAuthProvider =
    user.provider ||
    (user.facebookId ? "facebook" : "google");

  const providerId =
    user.providerId ||
    (provider === "facebook"
      ? user.facebookId
      : user.googleId);

  if (
    !user.id ||
    !email ||
    !providerId ||
    (provider !== "google" && provider !== "facebook")
  ) {
    throw new Error("Invalid seller account information.");
  }

  const now = Math.floor(Date.now() / 1000);

  const session: SellerSession = {
    userId: user.id,
    email,
    name: user.name.trim(),
    provider,
    providerId,
    ...(provider === "google"
      ? { googleId: providerId }
      : { facebookId: providerId }),
    issuedAt: now,
    expiresAt: now + SESSION_DURATION,
  };

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, createToken(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function getSellerSession(): Promise<SellerSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) return null;

    return verifyToken(token);
  } catch {
    return null;
  }
}

export async function clearSellerSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(COOKIE_NAME);
}
