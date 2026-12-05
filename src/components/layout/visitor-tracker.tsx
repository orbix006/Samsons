"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SESSION_TRACK_PREFIX = "samson_vt_seen_";

/**
 * Fires a lightweight privacy-safe beacon once per day per browser session
 * on public routes so unique visitor analytics stay accurate without slowing render.
 */
export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    const todayKey = `${SESSION_TRACK_PREFIX}${new Date().toISOString().slice(0, 10)}`;
    try {
      if (window.sessionStorage.getItem(todayKey) === "1") {
        return;
      }
      window.sessionStorage.setItem(todayKey, "1");
    } catch {
      // Ignore storage access errors; server cookie + hashed-IP DB constraint still deduplicate.
    }

    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {
      // Non-critical analytics should never interrupt browsing.
    });
  }, [pathname]);

  return null;
}
