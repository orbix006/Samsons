"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { AuthTab } from "@/components/auth/auth-card";
import { AuthModal } from "@/components/auth/auth-modal";
import { useLoaderState } from "@/components/layout/loader-context";
import { createClient } from "@/lib/supabase/client";

function MusicalProfileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[19px] w-[19px] sm:h-[21px] sm:w-[21px]"
    >
      {/* Minimal profile head */}
      <circle
        cx="10.5"
        cy="8.75"
        r="3.1"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {/* Graceful curved shoulder silhouette */}
      <path
        d="M5.25 18.25c.65-2.65 2.75-4.15 5.25-4.15s4.6 1.5 5.25 4.15"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {/* Subtle antique-tan musical eighth note integrated into top-right */}
      <circle
        cx="16.5"
        cy="9.75"
        r="1.35"
        className="fill-tan stroke-tan"
        strokeWidth="0.75"
      />
      <path
        d="M17.65 9.6V4.9c.9.45 1.55 1.05 1.75 1.95"
        className="stroke-tan"
        strokeWidth="1.35"
      />
    </svg>
  );
}

export interface AuthModalTriggerProps {
  initialTab?: AuthTab;
  autoOpenWhenUnauthenticated?: boolean;
}

const AUTO_OPEN_DELAY_MS = 650;

function isSupabaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Header sign-in icon button that opens the centered floating `AuthModal`
 * directly over the current page via React state without navigating to `/auth`.
 * When `autoOpenWhenUnauthenticated` is enabled, automatically opens the popup
 * after page reveal if there is no valid authenticated Supabase session.
 */
export function AuthModalTrigger({
  initialTab = "login",
  autoOpenWhenUnauthenticated = false,
}: AuthModalTriggerProps = {}) {
  const pathname = usePathname();
  const { isHeroReady } = useLoaderState();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [selectedTab, setSelectedTab] = useState<AuthTab>(initialTab);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hasAutoTriggeredRef = useRef(false);

  const openModal = (tab: AuthTab = initialTab) => {
    setSelectedTab(tab);
    setHasOpened(true);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    window.dispatchEvent(new CustomEvent("samson:auth-modal-closed"));
  };

  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ tab?: AuthTab }>;
      setSelectedTab(customEvent.detail?.tab ?? "login");
      setHasOpened(true);
      setIsOpen(true);
    };

    window.addEventListener("samson:open-auth-modal", handleOpenEvent);
    return () => {
      window.removeEventListener("samson:open-auth-modal", handleOpenEvent);
    };
  }, []);

  // Open automatically when no valid Supabase session exists (new visitors,
  // logged-out users, or expired sessions), while keeping public browsing free.
  useEffect(() => {
    if (
      !autoOpenWhenUnauthenticated ||
      !isHeroReady ||
      hasAutoTriggeredRef.current ||
      pathname === "/auth" ||
      pathname.startsWith("/admin")
    ) {
      return;
    }

    let cancelled = false;
    let openTimer: number | null = null;
    let subscription: { unsubscribe: () => void } | null = null;

    const scheduleAutoOpen = () => {
      if (cancelled || hasAutoTriggeredRef.current || openTimer !== null) {
        return;
      }

      openTimer = window.setTimeout(() => {
        openTimer = null;
        if (cancelled || hasAutoTriggeredRef.current) {
          return;
        }
        hasAutoTriggeredRef.current = true;
        setSelectedTab(initialTab);
        setHasOpened(true);
        setIsOpen(true);
      }, AUTO_OPEN_DELAY_MS);
    };

    const verifySessionAndMaybeOpen = async () => {
      if (!isSupabaseClientConfigured()) {
        scheduleAutoOpen();
        return;
      }

      try {
        const supabase = createClient();
        const {
          data: { subscription: authSubscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (cancelled) return;
          if (session?.user) {
            if (openTimer !== null) {
              window.clearTimeout(openTimer);
              openTimer = null;
            }
            setIsOpen(false);
          } else if (event === "SIGNED_OUT") {
            hasAutoTriggeredRef.current = false;
            scheduleAutoOpen();
          }
        });
        subscription = authSubscription;

        // Always validate the current session with `getUser()`, so expired
        // or invalid tokens are treated cleanly as logged-out state.
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (cancelled) return;
        if (error || !user) {
          scheduleAutoOpen();
        }
      } catch {
        scheduleAutoOpen();
      }
    };

    void verifySessionAndMaybeOpen();

    return () => {
      cancelled = true;
      if (openTimer !== null) {
        window.clearTimeout(openTimer);
      }
      subscription?.unsubscribe();
    };
  }, [autoOpenWhenUnauthenticated, isHeroReady, initialTab, pathname]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => openModal(initialTab)}
        aria-label="Log in or create an account"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title="Sign In"
        className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full border border-navy/35 bg-transparent text-deep-navy transition-all duration-200 ease-out motion-reduce:transition-none hover:scale-105 hover:border-tan hover:bg-tan/15 active:scale-95 motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:h-[42px] sm:w-[42px]"
      >
        <MusicalProfileIcon />
      </button>

      {hasOpened ? (
        <AuthModal
          isOpen={isOpen}
          initialTab={selectedTab}
          onClose={closeModal}
          restoreFocusToRef={triggerRef}
        />
      ) : null}
    </>
  );
}
