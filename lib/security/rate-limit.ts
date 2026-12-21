export interface RateLimitConfig {
  /** Unique bucket namespace (e.g., "api:auth", "action:admission-submit"). */
  namespace: string;
  /** Maximum number of allowed requests inside `windowMs`. */
  limit: number;
  /** Time window in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, BucketEntry>();

function pruneExpiredBuckets(now: number) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
  // If still above cap (e.g., spoofed IP flood), evict oldest entries.
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

/**
 * Memory-bounded fixed-window rate limiter.
 * Protects single-instance bursts and automated abuse without external dependencies.
 * For multi-region serverless deployments, pair with Vercel Firewall / Redis.
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
  now: number = Date.now()
): RateLimitResult {
  const safeId = (identifier || "unknown").slice(0, 128);
  const key = `${config.namespace}:${safeId}`;

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      pruneExpiredBuckets(now);
    }
    const resetAt = now + config.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit: config.limit,
      remaining: Math.max(0, config.limit - 1),
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil(config.windowMs / 1000)),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, config.limit - existing.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

  return {
    allowed: existing.count <= config.limit,
    limit: config.limit,
    remaining,
    resetAt: existing.resetAt,
    retryAfterSeconds,
  };
}

/**
 * Extracts a normalized client IP address from request headers.
 * Uses the first hop of `x-forwarded-for`, falling back to `x-real-ip` / `cf-connecting-ip`.
 */
export function getClientIpFromHeaders(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;

  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp && cfIp.length <= 64) return cfIp;

  return "local";
}

/**
 * Clears rate limit buckets (intended for unit tests).
 */
export function resetRateLimitStore() {
  buckets.clear();
}
