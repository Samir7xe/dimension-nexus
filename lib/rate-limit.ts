
import "server-only";

import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

type StoredRateLimit = {
  count: number;
  resetAt: number;
};

function getStorageKey(identifier: string): string {
  const hash = createHash("sha256")
    .update(identifier)
    .digest("hex");

  return `security_rate_limit_${hash}`;
}

function parseStoredValue(value: string): StoredRateLimit | null {
  try {
    const parsed = JSON.parse(value) as StoredRateLimit;

    if (
      !Number.isSafeInteger(parsed.count) ||
      !Number.isSafeInteger(parsed.resetAt) ||
      parsed.count < 0 ||
      parsed.resetAt < 0
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function enforceRateLimit(options: {
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const identifier = options.identifier.trim();
  const limit = Math.floor(options.limit);
  const windowSeconds = Math.floor(options.windowSeconds);

  if (
    !identifier ||
    identifier.length > 500 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 10000 ||
    !Number.isSafeInteger(windowSeconds) ||
    windowSeconds < 1 ||
    windowSeconds > 86400
  ) {
    throw new Error("Invalid rate limit configuration.");
  }

  const key = getStorageKey(identifier);
  const now = Math.floor(Date.now() / 1000);

  return prisma.$transaction(async (tx) => {
    // Acquire the transaction lock without returning PostgreSQL's void value.
    await tx.$queryRaw`
      WITH lock_result AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(
          hashtextextended(${key}, 0)
        )
      )
      SELECT 1 AS locked
      FROM lock_result
    `;

    const existing = await tx.siteSetting.findUnique({
      where: { key },
      select: { value: true },
    });

    const stored = existing
      ? parseStoredValue(existing.value)
      : null;

    let current: StoredRateLimit;

    if (!stored || stored.resetAt <= now) {
      current = {
        count: 1,
        resetAt: now + windowSeconds,
      };
    } else {
      current = {
        count: stored.count + 1,
        resetAt: stored.resetAt,
      };
    }

    await tx.siteSetting.upsert({
      where: { key },
      create: {
        key,
        value: JSON.stringify(current),
        group: "security-rate-limit",
        description: "Internal rate limit counter",
      },
      update: {
        value: JSON.stringify(current),
        group: "security-rate-limit",
        description: "Internal rate limit counter",
      },
    });

    const allowed = current.count <= limit;

    return {
      allowed,
      limit,
      remaining: Math.max(0, limit - current.count),
      retryAfterSeconds: allowed
        ? 0
        : Math.max(1, current.resetAt - now),
      resetAt: current.resetAt,
    };
  });
}

export function getRequestIdentifier(request: Request): string {
  const headers = request.headers;

  const vercelForwarded = headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  const realIp = headers.get("x-real-ip")?.trim();

  const ip = vercelForwarded || forwarded || realIp || "unknown";

  return ip.slice(0, 100);
}
