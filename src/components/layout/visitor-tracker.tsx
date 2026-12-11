"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SESSION_TRACK_PREFIX = "samson_vt_seen_";
const SESSION_ID_KEY = "samson_vt_session";
const CONSENT_STORAGE_KEY = "samson_cookie_notice_dismissed";

function getOrCreateSessionToken(): string | undefined {
  try {
    let token = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (!token) {
      token =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID().replace(/-/g, "")
          : `${Date.now()}${Math.random().toString(36).slice(2, 12)}`;
      window.sessionStorage.setItem(SESSION_ID_KEY, token);
    }
    return token;
  } catch {
    return undefined;
  }
}

/**
 * Fires a lightweight privacy-safe beacon once per day per browser session
 * on public routes so unique visitor analytics stay accurate without inflating
 * counts on page refreshes.
 */
export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    const todayKey = `${SESSION_TRACK_PREFIX}${new Date().toISOString().slice(0, 10)}`;
    let sessionId: string | undefined;
    let consentStatus: "accepted" | "essential" = "essential";

    try {
      if (window.localStorage.getItem(CONSENT_STORAGE_KEY) === "1") {
        consentStatus = "accepted";
      }
      if (window.sessionStorage.getItem(todayKey) === "1") {
        return;
      }
      sessionId = getOrCreateSessionToken();
      window.sessionStorage.setItem(todayKey, "1");
    } catch {
      // Ignore storage access errors; server HttpOnly cookie + hashed-IP DB constraint still deduplicate.
    }

    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        sessionId,
        consentStatus,
      }),
      keepalive: true,
    }).catch(() => {
      // Non-critical analytics should never interrupt browsing.
    });
  }, [pathname]);

  return null;
}
