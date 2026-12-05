"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useLoaderState } from "@/components/layout/loader-context";
import { Eyebrow, LoadingSpinner } from "@/components/ui";
import { useAccessibleModal } from "@/hooks";

const subscribeClientSnapshot = () => () => { };

const DynamicContactEnquiryForm = dynamic(
  () =>
    import("@/components/forms/contact-enquiry-form").then(
      (mod) => mod.ContactEnquiryForm,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[260px] items-center justify-center">
        <LoadingSpinner size="md" label="Loading enquiry form" />
      </div>
    ),
  },
);

const POPUP_DELAY_MS = 5000;
const SUBMIT_SUPPRESSION_DAYS = 30;
const SUBMIT_SUPPRESSION_MS = SUBMIT_SUPPRESSION_DAYS * 24 * 60 * 60 * 1000;

const SESSION_DISMISSED_KEY = "samson_enquiry_popup_dismissed_session";
const LOCAL_SUBMITTED_UNTIL_KEY = "samson_enquiry_popup_submitted_until";

/**
 * Prevents multiple simultaneous EnquiryPopup instances from scheduling or
 * opening concurrently in the same browser runtime.
 */
let activePopupOwner: symbol | null = null;

function isAllowedPopupRoute(pathname: string | null): boolean {
  return pathname === "/";
}

interface PopupSubmissionSuppression {
  submitted: true;
  expiresAt: number;
}

function readValidSubmissionExpiry(rawValue: string): number | null {
  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "submitted" in parsed &&
      "expiresAt" in parsed &&
      (parsed as { submitted?: unknown }).submitted === true &&
      typeof (parsed as { expiresAt?: unknown }).expiresAt === "number"
    ) {
      const expiresAt = (parsed as { expiresAt: number }).expiresAt;
      return Number.isFinite(expiresAt) ? expiresAt : null;
    }

    if (typeof parsed === "number" && Number.isFinite(parsed)) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

function isPopupSuppressed(): boolean {
  if (typeof window === "undefined") {
    return true;
  }

  try {
    if (window.sessionStorage.getItem(SESSION_DISMISSED_KEY) === "1") {
      return true;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }

  try {
    const rawValue = window.localStorage.getItem(LOCAL_SUBMITTED_UNTIL_KEY);
    if (rawValue) {
      const expiresAt = readValidSubmissionExpiry(rawValue);
      if (expiresAt !== null && expiresAt > Date.now()) {
        return true;
      }
      window.localStorage.removeItem(LOCAL_SUBMITTED_UNTIL_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }

  return false;
}

function markPopupDismissedForSession(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(SESSION_DISMISSED_KEY, "1");
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
}

function markPopupSubmittedForThirtyDays(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const record: PopupSubmissionSuppression = {
      submitted: true,
      expiresAt: Date.now() + SUBMIT_SUPPRESSION_MS,
    };
    window.localStorage.setItem(
      LOCAL_SUBMITTED_UNTIL_KEY,
      JSON.stringify(record),
    );
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
}

export interface EnquiryPopupProps {
  instrumentOptions: readonly string[];
}

export function EnquiryPopup({ instrumentOptions }: EnquiryPopupProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const { isHeroReady } = useLoaderState();
  const isHydrated = useSyncExternalStore(
    subscribeClientSnapshot,
    () => true,
    () => false,
  );

  const headingId = useId();
  const descriptionId = useId();
  const isOwnerRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  const isAllowedRoute = isAllowedPopupRoute(pathname);
  const shouldShow = isOpen && isAllowedRoute;

  const handleDismiss = useCallback(() => {
    markPopupDismissedForSession();
    setIsOpen(false);
  }, []);

  const handleSuccess = useCallback(() => {
    markPopupSubmittedForThirtyDays();
  }, []);

  // Prevent multiple simultaneous EnquiryPopup instances from scheduling or opening.
  useEffect(() => {
    const instanceId = Symbol("enquiry-popup");
    if (activePopupOwner === null) {
      activePopupOwner = instanceId;
      isOwnerRef.current = true;
    }

    return () => {
      if (activePopupOwner === instanceId) {
        activePopupOwner = null;
      }
      isOwnerRef.current = false;
    };
  }, []);

  // Wait 5s after the loader finishes before displaying on `/` once per session,
  // deferring cleanly until any active auth modal closes so dialogs never stack.
  useEffect(() => {
    if (
      !isOwnerRef.current ||
      !isHeroReady ||
      !isAllowedRoute ||
      isOpen ||
      isPopupSuppressed()
    ) {
      return;
    }

    if (timerRef.current !== null) {
      return;
    }

    let waitForAuthClose = false;

    const tryOpen = () => {
      if (!isOwnerRef.current || !isAllowedRoute || isPopupSuppressed()) {
        return;
      }

      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        waitForAuthClose = true;
        return;
      }

      markPopupDismissedForSession();
      setIsOpen(true);
    };

    const handleAuthClosed = () => {
      if (!waitForAuthClose) {
        return;
      }
      waitForAuthClose = false;
      window.setTimeout(tryOpen, 450);
    };

    window.addEventListener("samson:auth-modal-closed", handleAuthClosed);

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      tryOpen();
    }, POPUP_DELAY_MS);

    return () => {
      window.removeEventListener("samson:auth-modal-closed", handleAuthClosed);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isHeroReady, isAllowedRoute, isOpen]);

  useAccessibleModal({
    isOpen: shouldShow,
    onClose: handleDismiss,
    dialogRef,
  });

  if (!isHydrated) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {shouldShow ? (
        <motion.div
          key="enquiry-popup-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.24 }}
          onClick={handleDismiss}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/65 px-3.5 py-4 backdrop-blur-[4px] sm:p-6"
        >
          {/* Compact Warm Cream Enquiry Card (~440px desktop width) */}
          <motion.div
            key="enquiry-popup-card"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative z-10 max-h-[88vh] w-[calc(100vw-28px)] overflow-x-hidden overflow-y-auto rounded-[16px] border border-tan/55 bg-cream p-4 text-deep-navy shadow-[0_20px_44px_-16px_rgba(12,22,41,0.34)] outline-none sm:max-h-[85vh] sm:w-[min(90vw,460px)] sm:p-5 lg:w-[440px] lg:max-w-[480px] lg:p-6"
          >
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close enquiry popup"
              className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-tan/55 bg-beige/90 text-deep-navy shadow-xs transition-colors duration-200 motion-reduce:transition-none hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-navy sm:right-4 sm:top-4"
            >
              <X aria-hidden="true" className="h-4 w-4" strokeWidth={2.1} />
            </button>

            <div className="mb-3.5 pr-9 sm:mb-4">
              <Eyebrow className="text-[0.6875rem] tracking-[0.2em]">
                ENQUIRY
              </Eyebrow>
              <h2
                id={headingId}
                className="mt-1 font-serif text-[1.4rem] font-semibold leading-tight tracking-tight text-deep-navy sm:text-[1.6rem]"
              >
                Let&rsquo;s Begin Your Musical{" "}
                <span className="font-medium italic text-brown">Journey</span>
              </h2>
              <p
                id={descriptionId}
                className="mt-1 font-sans text-xs leading-relaxed text-deep-navy/75 sm:text-[0.8125rem]"
              >
                Share your details with us and our team will help you find the
                perfect music class.
              </p>
            </div>

            <DynamicContactEnquiryForm
              instrumentOptions={instrumentOptions}
              source="popup"
              variant="embedded"
              onSuccess={handleSuccess}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
