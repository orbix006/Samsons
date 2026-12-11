import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { extractTrustedClientIp } from "@/lib/services/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

const VISITOR_COOKIE_NAME = "samson_vt";
const RETENTION_DAYS = 90;
const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptime|preview/i;

function normalizeVisitorIp(headers: Headers): string | null {
  const extracted = extractTrustedClientIp(headers);
  if (extracted && extracted !== "unknown") {
    return extracted.replace(/^::ffff:/i, "").trim().toLowerCase();
  }

  // Only fall back to loopback in local dev when reverse-proxy headers are absent.
  const host = headers.get("host") ?? "";
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    return "127.0.0.1";
  }

  return null;
}

function hashVisitorIp(normalizedIp: string): string {
  const serverSalt =
    process.env.ANALYTICS_HASH_SALT?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "samson-analytics-local-salt";

  return createHmac("sha256", serverSalt)
    .update(normalizedIp)
    .digest("hex");
}

function sanitizeTrackedPath(rawPath: unknown): string {
  if (typeof rawPath !== "string") return "/";
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed.slice(0, 120);
}

/**
 * Privacy-safe unique visitor tracking endpoint.
 * POST /api/track
 *
 * - Never stores raw IP addresses (only an irreversible HMAC-SHA256 digest).
 * - Deduplicates repeated page refreshes via a first-party HttpOnly cookie AND
 *   a PostgreSQL unique `(visitor_hash, visit_date)` constraint.
 */
export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (BOT_UA_PATTERN.test(userAgent)) {
    return NextResponse.json({ tracked: false, reason: "bot" }, { status: 200 });
  }

  let body: { path?: unknown; sessionId?: unknown; consentStatus?: unknown } = {};
  try {
    body = (await request.json()) as {
      path?: unknown;
      sessionId?: unknown;
      consentStatus?: unknown;
    };
  } catch {
    body = {};
  }

  const cleanSessionId =
    typeof body.sessionId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.sessionId)
      ? body.sessionId
      : null;
  const cleanConsent =
    body.consentStatus === "accepted" ? "accepted" : "essential";

  const trackedPath = sanitizeTrackedPath(body.path);
  if (
    trackedPath.startsWith("/admin") ||
    trackedPath.startsWith("/api") ||
    trackedPath.startsWith("/_next")
  ) {
    return NextResponse.json(
      { tracked: false, reason: "excluded_path" },
      { status: 200 },
    );
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  ) {
    return NextResponse.json(
      { tracked: false, reason: "analytics_not_configured" },
      { status: 200 },
    );
  }

  const normalizedIp = normalizeVisitorIp(request.headers);
  if (!normalizedIp) {
    return NextResponse.json(
      { tracked: false, reason: "no_client_ip" },
      { status: 200 },
    );
  }

  const visitorHash = hashVisitorIp(normalizedIp);
  const todayUtc = new Date().toISOString().slice(0, 10);
  const cookieToken = `${todayUtc}:${visitorHash.slice(0, 16)}`;

  // Repeated refresh check via first-party tracking cookie before touching DB
  const existingCookie = request.cookies.get(VISITOR_COOKIE_NAME)?.value;
  if (existingCookie === cookieToken) {
    return NextResponse.json(
      { tracked: true, deduplicated: true },
      { status: 200 },
    );
  }

  try {
    const supabase = createAdminClient();
    const { error: rpcError } = await supabase.rpc("record_unique_visit", {
      p_visitor_hash: visitorHash,
      p_path: trackedPath,
      p_session_id: cleanSessionId,
      p_consent_status: cleanConsent,
    });

    if (rpcError) {
      // Fallback for databases before migration 017 added session/consent args
      const legacyRpc = await supabase.rpc("record_unique_visit", {
        p_visitor_hash: visitorHash,
        p_path: trackedPath,
      });

      if (legacyRpc.error) {
        const now = new Date();
        const expiresAt = new Date(
          now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000,
        ).toISOString();

        const { error: upsertError } = await supabase
          .from("visitor_analytics")
          .upsert(
            {
              visitor_hash: visitorHash,
              visit_date: todayUtc,
              last_seen_at: now.toISOString(),
              last_path: trackedPath,
              expires_at: expiresAt,
            },
            {
              onConflict: "visitor_hash,visit_date",
              ignoreDuplicates: true,
            },
          );

        if (upsertError) {
          return NextResponse.json(
            { tracked: false, reason: "storage_unavailable" },
            { status: 200 },
          );
        }
      }
    }

    const response = NextResponse.json(
      { tracked: true, deduplicated: false },
      { status: 200 },
    );

    response.cookies.set(VISITOR_COOKIE_NAME, cookieToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch {
    return NextResponse.json(
      { tracked: false, reason: "unexpected_error" },
      { status: 200 },
    );
  }
}
