import "server-only";

import { cookies } from "next/headers";
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "dimension_nexus_seller_session_v1";
const SESSION_DURATION = 60 * 60 * 24 * 30;

export type SellerSession = {
  userId: string;
  email: string;
  name: string;
  googleId: string;
  issuedAt: number;
  expiresAt: number;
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

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as SellerSession;

    if (
      typeof session.userId !== "string" ||
      !session.userId ||
      typeof session.email !== "string" ||
      !session.email ||
      typeof session.name !== "string" ||
      typeof session.googleId !== "string" ||
      !session.googleId ||
      typeof session.issuedAt !== "number" ||
      typeof session.expiresAt !== "number"
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      session.issuedAt > now ||
      session.expiresAt <= now ||
      session.expiresAt - session.issuedAt !== SESSION_DURATION
    ) {
      return null;
    }

    return {
      ...session,
      email: session.email.toLowerCase(),
    };
  } catch {
    return null;
  }
}

export async function createSellerSession(
  user: {
    id: string;
    email: string;
    name: string;
    googleId: string;
  }
): Promise<void> {
  const email = user.email.trim().toLowerCase();

  if (
    !user.id ||
    !email ||
    !user.googleId
  ) {
    throw new Error("Invalid seller account information.");
  }

  const now = Math.floor(Date.now() / 1000);

  const session: SellerSession = {
    userId: user.id,
    email,
    name: user.name.trim(),
    googleId: user.googleId,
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
      
