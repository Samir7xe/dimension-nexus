import "server-only";

import { cookies } from "next/headers";
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "dimension_nexus_admin_session_v2";
const SESSION_DURATION = 60 * 60 * 8;

export type AdminSession = {
  email: string;
  issuedAt: number;
  expiresAt: number;
};

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || "";

  if (secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must contain at least 32 characters."
    );
  }

  return secret;
}

function getAllowedEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmailAllowed(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();

  return (
    normalizedEmail.length > 0 &&
    getAllowedEmails().includes(normalizedEmail)
  );
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

function createToken(session: AdminSession): string {
  const payload = Buffer.from(
    JSON.stringify(session)
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string): AdminSession | null {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;

    if (!payload || !signature) {
      return null;
    }

    const expectedSignature = Buffer.from(sign(payload));
    const receivedSignature = Buffer.from(signature);

    if (
      expectedSignature.length !== receivedSignature.length ||
      !timingSafeEqual(
        expectedSignature,
        receivedSignature
      )
    ) {
      return null;
    }

    const decoded = Buffer.from(
      payload,
      "base64url"
    ).toString("utf8");

    const session = JSON.parse(decoded) as AdminSession;

    if (
      typeof session.email !== "string" ||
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

    if (!isAdminEmailAllowed(session.email)) {
      return null;
    }

    return {
      email: session.email.toLowerCase(),
      issuedAt: session.issuedAt,
      expiresAt: session.expiresAt,
    };
  } catch {
    return null;
  }
}

export async function createAdminSession(
  email: string
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isAdminEmailAllowed(normalizedEmail)) {
    throw new Error("This email is not authorized.");
  }

  const now = Math.floor(Date.now() / 1000);

  const session: AdminSession = {
    email: normalizedEmail,
    issuedAt: now,
    expiresAt: now + SESSION_DURATION,
  };

  const token = createToken(session);
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    return verifyToken(token);
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
      }
