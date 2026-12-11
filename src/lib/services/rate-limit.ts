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
let cachedAuthLimiter: Ratelimit | null = null;

// In-memory sliding-window fallbacks when Upstash Redis is unavailable
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 5;
const authAttemptsFallback = new Map<string, number[]>();

const LEAD_WINDOW_MS = 60 * 60 * 1000;
const LEAD_MAX_SUBMISSIONS = 3;
const leadAttemptsFallback = new Map<string, number[]>();
const MAX_FALLBACK_KEYS = 2000;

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

function getAuthRateLimiter(): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  if (!cachedAuthLimiter) {
    cachedAuthLimiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(AUTH_MAX_ATTEMPTS, "15 m"),
      prefix: "samson:auth",
      analytics: false,
    });
  }

  return cachedAuthLimiter;
}

/**
 * Extracts a client IP strictly from platform-controlled proxy headers.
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
 */
export async function checkLeadRateLimit(
  clientIp: string,
): Promise<RateLimitCheckResult> {
  const limiter = getLeadsRateLimiter();
  if (limiter) {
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
        error: "Something went wrong. Please try again later.",
      };
    }
  }

  // Fallback per-IP sliding window when Upstash Redis is not configured
  const key = clientIp.trim() || "unknown";
  const now = Date.now();
  const windowStart = now - LEAD_WINDOW_MS;
  const recent = (leadAttemptsFallback.get(key) ?? []).filter(
    (ts) => ts > windowStart,
  );

  if (leadAttemptsFallback.size > MAX_FALLBACK_KEYS) {
    leadAttemptsFallback.clear();
  }

  if (recent.length >= LEAD_MAX_SUBMISSIONS) {
    leadAttemptsFallback.set(key, recent);
    return {
      allowed: false,
      configured: true,
      remaining: 0,
      reset: recent[0] + LEAD_WINDOW_MS,
      error:
        "Too many enquiries submitted from this network. Please try again later.",
    };
  }

  recent.push(now);
  leadAttemptsFallback.set(key, recent);
  return {
    allowed: true,
    configured: true,
    remaining: Math.max(0, LEAD_MAX_SUBMISSIONS - recent.length),
    reset: now + LEAD_WINDOW_MS,
  };
}

/**
 * Protects login and password reset flows against brute-force attacks
 * (5 attempts per 15 minutes per identifier/IP).
 */
export async function checkAuthRateLimit(
  identifierKey: string,
): Promise<RateLimitCheckResult> {
  const normalizedKey = identifierKey.trim().toLowerCase() || "unknown";
  const limiter = getAuthRateLimiter();

  if (limiter) {
    try {
      const result = await limiter.limit(`auth:${normalizedKey}`);
      return {
        allowed: result.success,
        configured: true,
        remaining: result.remaining,
        reset: result.reset,
        error: result.success
          ? undefined
          : "Too many sign-in attempts. Please wait 15 minutes and try again.",
      };
    } catch {
      // Fall through to local sliding window check
    }
  }

  const now = Date.now();
  const windowStart = now - AUTH_WINDOW_MS;
  const recent = (authAttemptsFallback.get(normalizedKey) ?? []).filter(
    (ts) => ts > windowStart,
  );

  if (recent.length >= AUTH_MAX_ATTEMPTS) {
    authAttemptsFallback.set(normalizedKey, recent);
    return {
      allowed: false,
      configured: true,
      remaining: 0,
      reset: recent[0] + AUTH_WINDOW_MS,
      error: "Too many sign-in attempts. Please wait 15 minutes and try again.",
    };
  }

  recent.push(now);
  authAttemptsFallback.set(normalizedKey, recent);
  return {
    allowed: true,
    configured: true,
    remaining: Math.max(0, AUTH_MAX_ATTEMPTS - recent.length),
    reset: now + AUTH_WINDOW_MS,
  };
}
