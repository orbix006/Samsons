import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/services/rate-limit.ts must only be imported on the server.",
  );
}

export interface RateLimitCheckResult {
  allowed: boolean;
  configured: boolean;
  remaining: number;
  reset: number;
  error?: string;
}

let cachedLeadsLimiter: Ratelimit | null = null;

function getLeadsRateLimiter(): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  if (!cachedLeadsLimiter) {
    cachedLeadsLimiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(3, "1 h"),
      prefix: "samson:leads",
      analytics: false,
    });
  }

  return cachedLeadsLimiter;
}

/**
 * Extracts a client IP strictly from platform-controlled proxy headers
 * (`cf-connecting-ip`, `x-vercel-forwarded-for`, `x-real-ip`, or `x-forwarded-for`
 * only when trusted hosting infrastructure overwrites it).
 * Never accepts IP values from the request body.
 */
export function extractTrustedClientIp(headers: Headers): string {
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedFor) return forwardedFor;

  return "unknown";
}

/**
 * Enforces 3 lead submissions per IP address per hour using Upstash Redis.
 * Fails closed when Upstash credentials are missing so protection is never faked.
 */
export async function checkLeadRateLimit(
  clientIp: string,
): Promise<RateLimitCheckResult> {
  const limiter = getLeadsRateLimiter();
  if (!limiter) {
    return {
      allowed: false,
      configured: false,
      remaining: 0,
      reset: 0,
      error: "Rate limiting is not configured on the server.",
    };
  }

  try {
    const result = await limiter.limit(`ip:${clientIp}`);
    return {
      allowed: result.success,
      configured: true,
      remaining: result.remaining,
      reset: result.reset,
      error: result.success
        ? undefined
        : "Too many enquiries submitted from this network. Please try again later.",
    };
  } catch {
    return {
      allowed: false,
      configured: true,
      remaining: 0,
      reset: 0,
      error: "Unable to process request right now. Please try again shortly.",
    };
  }
}
