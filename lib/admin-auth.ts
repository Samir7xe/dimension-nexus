
import "server-only";

import { cookies, headers } from "next/headers";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, getRequestIdentifier } from "@/lib/rate-limit";

const COOKIE_NAME = "dimension_nexus_admin_session_v2";
const OTP_COOKIE_NAME = "dimension_nexus_admin_otp_email";
const TRUSTED_COOKIE_NAME = "dimension_nexus_admin_trusted_browser";

const SESSION_DURATION = 60 * 60 * 8;
const TRUSTED_BROWSER_DURATION = 60 * 60 * 24;
const OTP_DURATION = 10 * 60;
const OTP_RESEND_COOLDOWN = 60;
const OTP_MAX_ATTEMPTS = 5;

type AdminSession = {
  email: string;
  issuedAt: number;
  expiresAt: number;
};

type OtpChallenge = {
  email: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
};

type OtpReservation = {
  lastSentAt: number;
  pendingUntil: number;
  token: string;
};

type TrustedBrowser = {
  email: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
};

async function enforceAdminLimit(
  action: "login" | "verify" | "resend",
  email?: string
): Promise<void> {
  const requestHeaders = await headers();
  const request = new Request("https://dimension-nexus.invalid", {
    headers: requestHeaders,
  });
  const ip = getRequestIdentifier(request);
  const normalizedEmail = (email || "").trim().toLowerCase();

  const policies = {
    login: { ipLimit: 15, emailLimit: 10, window: 900 },
    verify: { ipLimit: 10, emailLimit: 8, window: 600 },
    resend: { ipLimit: 5, emailLimit: 3, window: 3600 },
  } as const;

  const policy = policies[action];

  const ipResult = await enforceRateLimit({
    identifier: `admin:${action}:ip:${ip}`,
    limit: policy.ipLimit,
    windowSeconds: policy.window,
  });

  if (!ipResult.allowed) {
    throw new Error(
      `Too many attempts. Please wait ${ipResult.retryAfterSeconds} seconds and try again.`
    );
  }

  if (normalizedEmail) {
    const emailResult = await enforceRateLimit({
      identifier: `admin:${action}:email:${normalizedEmail}`,
      limit: policy.emailLimit,
      windowSeconds: policy.window,
    });

    if (!emailResult.allowed) {
      throw new Error(
        `Too many attempts for this account. Please wait ${emailResult.retryAfterSeconds} seconds and try again.`
      );
    }
  }
}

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

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  return left.length === right.length && timingSafeEqual(left, right);
}

function sign(payload: string, purpose: string): string {
  return createHmac("sha256", getSecret())
    .update(`${purpose}:${payload}`)
    .digest("base64url");
}

function createSignedToken(payload: string, purpose: string): string {
  return `${payload}.${sign(payload, purpose)}`;
}

function verifySignedToken(token: string, purpose: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;
    if (!payload || !signature) return null;

    const expected = Buffer.from(sign(payload, purpose));
    const received = Buffer.from(signature);

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function createSessionToken(session: AdminSession): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return createSignedToken(payload, "admin-session");
}

function verifySessionToken(token: string): AdminSession | null {
  try {
    const payload = verifySignedToken(token, "admin-session");
    if (!payload) return null;

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as AdminSession;

    if (
      typeof session.email !== "string" ||
      !Number.isSafeInteger(session.issuedAt) ||
      !Number.isSafeInteger(session.expiresAt)
    ) {
      return null;
    }

    const email = session.email.trim().toLowerCase();
    const now = Math.floor(Date.now() / 1000);

    if (
      !isAdminEmailAllowed(email) ||
      session.issuedAt > now ||
      session.expiresAt <= now ||
      session.expiresAt - session.issuedAt !== SESSION_DURATION
    ) {
      return null;
    }

    return { email, issuedAt: session.issuedAt, expiresAt: session.expiresAt };
  } catch {
    return null;
  }
}

function createTrustedBrowserToken(trusted: TrustedBrowser): string {
  const payload = Buffer.from(JSON.stringify(trusted)).toString("base64url");
  return createSignedToken(payload, "admin-trusted-browser");
}

function verifyTrustedBrowserToken(
  token: string,
  expectedEmail: string
): boolean {
  try {
    const payload = verifySignedToken(token, "admin-trusted-browser");
    if (!payload) return false;

    const trusted = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as TrustedBrowser;

    const now = Math.floor(Date.now() / 1000);

    return (
      typeof trusted.email === "string" &&
      trusted.email.toLowerCase() === expectedEmail &&
      Number.isSafeInteger(trusted.issuedAt) &&
      Number.isSafeInteger(trusted.expiresAt) &&
      trusted.issuedAt <= now &&
      trusted.expiresAt > now &&
      trusted.expiresAt - trusted.issuedAt === TRUSTED_BROWSER_DURATION &&
      typeof trusted.nonce === "string" &&
      trusted.nonce.length >= 32
    );
  } catch {
    return false;
  }
}

async function createAdminSession(email: string): Promise<void> {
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

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, createSessionToken(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

async function trustCurrentBrowser(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = Math.floor(Date.now() / 1000);

  const trusted: TrustedBrowser = {
    email: normalizedEmail,
    issuedAt: now,
    expiresAt: now + TRUSTED_BROWSER_DURATION,
    nonce: randomBytes(32).toString("hex"),
  };

  const cookieStore = await cookies();

  cookieStore.set(TRUSTED_COOKIE_NAME, createTrustedBrowserToken(trusted), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: TRUSTED_BROWSER_DURATION,
  });
}

function otpStorageKey(email: string): string {
  const hash = createHash("sha256").update(email.toLowerCase()).digest("hex");
  return `admin_otp_${hash}`;
}

function otpReservationKey(email: string): string {
  const hash = createHash("sha256").update(email.toLowerCase()).digest("hex");
  return `admin_otp_reservation_${hash}`;
}

function parseOtpReservation(value: string): OtpReservation | null {
  try {
    const data = JSON.parse(value) as OtpReservation;

    if (
      !Number.isSafeInteger(data.lastSentAt) ||
      !Number.isSafeInteger(data.pendingUntil) ||
      typeof data.token !== "string" ||
      data.token.length < 32
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

function hashOtp(email: string, code: string): string {
  return createHmac("sha256", getSecret())
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

function parseChallenge(value: string): OtpChallenge | null {
  try {
    const data = JSON.parse(value) as OtpChallenge;

    if (
      typeof data.email !== "string" ||
      typeof data.codeHash !== "string" ||
      !Number.isSafeInteger(data.expiresAt) ||
      !Number.isSafeInteger(data.attempts) ||
      !Number.isSafeInteger(data.lastSentAt)
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

async function sendOtpEmail(email: string, code: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY || "";
  const from = process.env.RESEND_FROM_EMAIL || "";

  if (!apiKey || !from) {
    throw new Error(
      "Resend configuration is missing. Set RESEND_API_KEY and RESEND_FROM_EMAIL."
    );
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Dimension Nexus Admin Verification Code",
      text:
        `Your Dimension Nexus admin verification code is ${code}. ` +
        "It expires in 10 minutes. If you did not request this code, ignore this email.",
      html: `
        <div style="font-family:Arial,sans-serif;background:#071426;padding:32px;color:#eaf4ff">
          <div style="max-width:460px;margin:auto;padding:28px;border:1px solid #29445d;border-radius:18px;background:#10243b">
            <p style="color:#70e8dc;font-size:12px;letter-spacing:2px;font-weight:bold">DIMENSION NEXUS</p>
            <h2 style="color:#ffffff">Admin verification</h2>
            <p style="color:#b6c8da">Use this one-time code to complete your secure admin login.</p>
            <div style="margin:25px 0;padding:18px;text-align:center;border-radius:12px;background:#071426;color:#70e8dc;font-size:32px;font-weight:bold;letter-spacing:9px">${code}</div>
            <p style="color:#a7bbd0;font-size:13px">This code expires in 10 minutes. You can use it only once.</p>
            <p style="color:#8298b1;font-size:11px">If you did not request this code, you can safely ignore this email.</p>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    console.error("Resend email request failed:", result);

    throw new Error(
      "Could not send the verification email. Check your Resend configuration."
    );
  }
}

async function withSerializableTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prisma.$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? (error as { code?: string }).code
          : undefined;

      if (code !== "P2034" || attempt === maxAttempts) {
        throw error;
      }
    }
  }

  throw new Error("Could not complete the admin OTP transaction.");
}

async function issueOtp(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isAdminEmailAllowed(normalizedEmail)) {
    throw new Error("This email is not authorized.");
  }

  const key = otpStorageKey(normalizedEmail);
  const reservationKey = otpReservationKey(normalizedEmail);
  const now = Math.floor(Date.now() / 1000);
  const reservationToken = randomBytes(32).toString("hex");
  const pendingUntil = now + 120;
  let previousLastSentAt = 0;

  await withSerializableTransaction(async (tx) => {
    const existing = await tx.siteSetting.findUnique({
      where: { key: reservationKey },
      select: { value: true },
    });

    const previous = existing ? parseOtpReservation(existing.value) : null;

    if (
      previous &&
      (previous.pendingUntil > now ||
        (previous.lastSentAt > 0 &&
          now - previous.lastSentAt < OTP_RESEND_COOLDOWN))
    ) {
      throw new Error(
        "Please wait before requesting another verification code."
      );
    }

    previousLastSentAt = previous?.lastSentAt ?? 0;

    const reservation: OtpReservation = {
      lastSentAt: previousLastSentAt,
      pendingUntil,
      token: reservationToken,
    };

    await tx.siteSetting.upsert({
      where: { key: reservationKey },
      create: {
        key: reservationKey,
        value: JSON.stringify(reservation),
        group: "admin-security",
        description: "Temporary admin OTP email delivery reservation",
      },
      update: {
        value: JSON.stringify(reservation),
        group: "admin-security",
        description: "Temporary admin OTP email delivery reservation",
      },
    });
  });

  const code = String(randomInt(100000, 1000000));

  const challenge: OtpChallenge = {
    email: normalizedEmail,
    codeHash: hashOtp(normalizedEmail, code),
    expiresAt: now + OTP_DURATION,
    attempts: 0,
    lastSentAt: now,
  };

  try {
    await sendOtpEmail(normalizedEmail, code);
  } catch (error) {
    const reservationValue = JSON.stringify({
      lastSentAt: previousLastSentAt,
      pendingUntil,
      token: reservationToken,
    } satisfies OtpReservation);

    await prisma.siteSetting.deleteMany({
      where: { key: reservationKey, value: reservationValue },
    });

    throw error;
  }

  await withSerializableTransaction(async (tx) => {
    const current = await tx.siteSetting.findUnique({
      where: { key: reservationKey },
      select: { value: true },
    });

    const reservation = current
      ? parseOtpReservation(current.value)
      : null;

    if (!reservation || reservation.token !== reservationToken) {
      throw new Error(
        "The verification request changed. Please request a new code."
      );
    }

    await tx.siteSetting.upsert({
      where: { key },
      create: {
        key,
        value: JSON.stringify(challenge),
        group: "admin-security",
        description: "Temporary hashed admin email OTP challenge",
      },
      update: {
        value: JSON.stringify(challenge),
        group: "admin-security",
        description: "Temporary hashed admin email OTP challenge",
      },
    });

    await tx.siteSetting.update({
      where: { key: reservationKey },
      data: {
        value: JSON.stringify({
          lastSentAt: now,
          pendingUntil: 0,
          token: reservationToken,
        } satisfies OtpReservation),
      },
    });
  });

  const cookieStore = await cookies();

  cookieStore.set(OTP_COOKIE_NAME, normalizedEmail, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: OTP_DURATION,
  });
}

/**
 * Returns true when email verification is required.
 * Returns false when the trusted-browser cookie permits login.
 * Password verification remains required for every login.
 */
export async function requestAdminOtp(
  email: string,
  password: string
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();

  await enforceAdminLimit("login", normalizedEmail);

  const correctPassword = process.env.ADMIN_PASSWORD || "";

  if (
    !isAdminEmailAllowed(normalizedEmail) ||
    !correctPassword ||
    !safeEqual(password, correctPassword)
  ) {
    throw new Error("Email or password is incorrect.");
  }

  getSecret();

  const cookieStore = await cookies();
  const trustedToken = cookieStore.get(TRUSTED_COOKIE_NAME)?.value || "";

  if (
    trustedToken &&
    verifyTrustedBrowserToken(trustedToken, normalizedEmail)
  ) {
    await createAdminSession(normalizedEmail);
    cookieStore.delete(OTP_COOKIE_NAME);
    return false;
  }

  await issueOtp(normalizedEmail);
  return true;
}

export async function resendAdminOtp(): Promise<void> {
  const cookieStore = await cookies();
  const email = cookieStore.get(OTP_COOKIE_NAME)?.value || "";

  if (!email || !isAdminEmailAllowed(email)) {
    throw new Error(
      "Your verification session has expired. Sign in again."
    );
  }

  await enforceAdminLimit("resend", email);
  await issueOtp(email);
}

export async function verifyAdminOtp(code: string): Promise<void> {
  const normalizedCode = code.trim();

  if (!/^\d{6}$/.test(normalizedCode)) {
    throw new Error("Enter the six-digit verification code.");
  }

  const cookieStore = await cookies();
  const email = (
    cookieStore.get(OTP_COOKIE_NAME)?.value || ""
  ).trim().toLowerCase();

  if (!email || !isAdminEmailAllowed(email)) {
    throw new Error(
      "Your verification session has expired. Sign in again."
    );
  }

  await enforceAdminLimit("verify", email);

  const key = otpStorageKey(email);
  const record = await prisma.siteSetting.findUnique({
    where: { key },
    select: { value: true },
  });

  if (!record) {
    throw new Error("Verification code expired. Request a new code.");
  }

  const challenge = parseChallenge(record.value);
  const now = Math.floor(Date.now() / 1000);

  if (
    !challenge ||
    challenge.email !== email ||
    challenge.expiresAt <= now ||
    challenge.attempts >= OTP_MAX_ATTEMPTS
  ) {
    const removed = await prisma.siteSetting.deleteMany({
      where: { key, value: record.value },
    });

    if (removed.count === 1) cookieStore.delete(OTP_COOKIE_NAME);

    throw new Error("Verification code expired. Request a new code.");
  }

  const submittedHash = hashOtp(email, normalizedCode);

  if (!safeEqual(submittedHash, challenge.codeHash)) {
    const nextAttempts = challenge.attempts + 1;

    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      const consumed = await prisma.siteSetting.deleteMany({
        where: { key, value: record.value },
      });

      if (consumed.count === 1) {
        cookieStore.delete(OTP_COOKIE_NAME);
        throw new Error(
          "Too many incorrect attempts. Sign in again to request a new code."
        );
      }

      throw new Error(
        "The verification code changed. Please enter the latest code."
      );
    }

    const updated = await prisma.siteSetting.updateMany({
      where: { key, value: record.value },
      data: {
        value: JSON.stringify({
          ...challenge,
          attempts: nextAttempts,
        }),
      },
    });

    if (updated.count !== 1) {
      throw new Error(
        "The verification code changed. Please enter the latest code."
      );
    }

    throw new Error(
      `Incorrect verification code. ${OTP_MAX_ATTEMPTS - nextAttempts} attempts remaining.`
    );
  }

  const consumed = await prisma.siteSetting.deleteMany({
    where: { key, value: record.value },
  });

  if (consumed.count !== 1) {
    throw new Error(
      "This verification code has already been used or replaced. Request a new code."
    );
  }

  cookieStore.delete(OTP_COOKIE_NAME);

  await createAdminSession(email);
  await trustCurrentBrowser(email);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) return null;

    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();

  // Do not invalidate another browser's pending verification challenge.
  cookieStore.delete(COOKIE_NAME);
  cookieStore.delete(OTP_COOKIE_NAME);

  // Trusted-browser cookie remains valid until its normal expiry.
}
