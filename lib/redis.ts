
type RedisCommandResponse<T> = {
  result?: T;
  error?: string;
};

const REDIS_TIMEOUT_MS = 2500;
const REDIS_KEY_PREFIX = "dimension-nexus:";

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    return null;
  }

  return {
    url: url.replace(/\/+$/, ""),
    token,
  };
}

async function executeRedisCommand<T>(
  command: string[]
): Promise<T | null> {
  const config = getRedisConfig();

  if (!config) {
    return null;
  }

  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const data =
      (await response.json()) as RedisCommandResponse<T>;

    if (data.error) {
      return null;
    }

    return data.result ?? null;
  } catch {
    return null;
  }
}

export async function redisGet<T>(
  key: string
): Promise<T | null> {
  const result = await executeRedisCommand<string>([
    "GET",
    `${REDIS_KEY_PREFIX}${key}`,
  ]);

  if (typeof result !== "string") {
    return null;
  }

  try {
    return JSON.parse(result) as T;
  } catch {
    return null;
  }
}

export async function redisSet<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<boolean> {
  if (
    !Number.isFinite(ttlSeconds) ||
    ttlSeconds <= 0
  ) {
    return false;
  }

  const result = await executeRedisCommand<string>([
    "SET",
    `${REDIS_KEY_PREFIX}${key}`,
    JSON.stringify(value),
    "EX",
    String(Math.floor(ttlSeconds)),
  ]);

  return result === "OK";
}

export async function redisDelete(
  ...keys: string[]
): Promise<boolean> {
  if (keys.length === 0) {
    return true;
  }

  const result = await executeRedisCommand<number>([
    "DEL",
    ...keys.map((key) => `${REDIS_KEY_PREFIX}${key}`),
  ]);

  return result !== null;
}
