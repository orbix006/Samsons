"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Cookie, X } from "lucide-react";
import Link from "next/link";
import { useLoaderState } from "@/components/layout/loader-context";
import { siteConfig } from "@/lib/config/site";

const COOKIE_NOTICE_STORAGE_KEY = "samson_cookie_notice_acknowledged";

/**
 * Unobtrusive notice explaining the academy website's first-party
 * visitor-tracking cookie and remembering acknowledgment locally.
 */
export function CookieNotice() {
  const { isHeroReady } = useLoaderState();
  const prefersReducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!isHeroReady) {
      return;
    }

    let isAcknowledged = false;
    try {
      isAcknowledged =
        window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) === "1";
    } catch {
      isAcknowledged = false;
    }

    if (isAcknowledged) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setIsVisible(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [isHeroReady]);

  const handleAcknowledge = () => {
    try {
      window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access failures in restricted environments.
    }
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible ? (
        <motion.aside
          key="first-party-cookie-notice"
          role="region"
          aria-label="Cookie notice"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
          className="fixed bottom-4 left-4 right-4 z-30 rounded-[14px] border border-sand bg-surface-elevated/95 p-4 text-deep-navy shadow-elevated backdrop-blur-sm sm:right-auto sm:max-w-md sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-tan/40 bg-beige text-brown"
            >
              <Cookie className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1 pr-6">
              <p className="text-xs leading-relaxed text-muted sm:text-[13px]">
                We use a first-party cookie for basic visitor tracking. No
                third-party advertising or marketing trackers are used. Read our{" "}
                <Link
                  href={siteConfig.routes.privacy}
                  className="font-medium text-brown underline decoration-tan/50 underline-offset-4 hover:text-deep-navy focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-navy"
                >
                  Privacy Policy
                </Link>
                .
              </p>

              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAcknowledge}
                  className="inline-flex cursor-pointer items-center justify-center rounded-[8px] bg-tan px-3.5 py-1.5 text-xs font-semibold text-[#0C1629] transition-colors hover:bg-tan/85 focus-visible:outline-2 focus-visible:outline-navy"
                >
                  Got it
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAcknowledge}
              aria-label="Dismiss cookie notice"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-sand/80 transition-colors motion-reduce:transition-none hover:bg-navy hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
