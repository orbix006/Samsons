/**
 * Privacy-safe server & boundary logger.
 *
 * Strips emails, phone numbers, bearer tokens, passwords, and raw stack traces
 * before emitting structured diagnostic entries with UTC timestamps.
 */

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const BEARER_REGEX = /\b(Bearer\s+)[A-Za-z0-9._-]+\b/gi;
const PHONE_REGEX = /(?:\+?\d[\d\s()-]{7,}\d)/g;

const REDACTED_KEYS = new Set([
  "password",
  "token",
  "access_token",
  "refresh_token",
  "authorization",
  "cookie",
  "service_role",
  "secret",
  "email",
  "phone",
]);

function redactString(input: string): string {
  return input
    .replace(BEARER_REGEX, "$1[REDACTED]")
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(PHONE_REGEX, "[REDACTED_PHONE]");
}

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> {
  if (!meta) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      clean[key] = "[REDACTED]";
      continue;
    }
    if (typeof value === "string") {
      clean[key] = redactString(value).slice(0, 200);
    } else if (typeof value === "number" || typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}

export function logServerError(
  scope: string,
  error: unknown,
  meta?: Record<string, unknown>,
): void {
  const isProd = process.env.NODE_ENV === "production";
  const timestamp = new Date().toISOString();
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : undefined;
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message ?? "")
        : String(error ?? "Unknown error");

  const entry = {
    level: "error",
    timestamp,
    scope,
    code: code || undefined,
    message: redactString(rawMessage).slice(0, 300),
    ...sanitizeMeta(meta),
  };

  if (isProd) {
    console.error(JSON.stringify(entry));
  } else {
    console.error(`[${timestamp}] [${scope}]`, entry);
  }
}

export function logSecurityEvent(
  event: string,
  meta?: Record<string, unknown>,
): void {
  const entry = {
    level: "security",
    timestamp: new Date().toISOString(),
    event,
    ...sanitizeMeta(meta),
  };

  if (process.env.NODE_ENV === "production") {
    console.warn(JSON.stringify(entry));
  } else {
    console.warn(`[SECURITY] [${entry.timestamp}] ${event}`, entry);
  }
}
