"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { CallActionButton } from "@/components/ui/call-action-button";
import { SocialPlatformIcon } from "@/components/ui/social-platform-icon";
import { siteConfig, type NavItem } from "@/lib/config/site";
import type { PublicSocialLinkRecord } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils/cn";
import { buildWhatsAppUrl } from "@/lib/utils/format";

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: readonly NavItem[];
  activeSection: string;
  onNavigate: (item: NavItem) => void;
  socialLinks?: readonly PublicSocialLinkRecord[];
  branding?: {
    academyName?: string;
    logoUrl?: string | null;
  };
  contactQuick?: {
    phone?: string;
    altPhone?: string;
    whatsappNumber?: string;
    whatsappGreeting?: string;
  };
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  navItems,
  activeSection,
  onNavigate,
  socialLinks = [],
  branding,
  contactQuick,
}: MobileNavDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 lg:hidden"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.24 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0C1629]/60 backdrop-blur-xs"
          />

          {/* Full-Height Navy Drawer */}
          <motion.nav
            aria-label="Mobile primary navigation"
            initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: "spring", stiffness: 320, damping: 34 }
            }
            className="fixed right-0 top-0 flex h-dvh w-full max-w-sm flex-col justify-between border-l border-sand bg-cream px-6 py-6 text-deep-navy shadow-elevated"
          >
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 items-center justify-between border-b border-sand pb-5">
                <AcademyLogo
                  tone="auto"
                  variant="compact"
                  customLogoSrc={branding?.logoUrl}
                  customAlt={branding?.academyName}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(navItems[0]);
                    onClose();
                  }}
                />
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-beige text-deep-navy transition-colors hover:border-tan hover:bg-tan/20 focus-visible:outline-2 focus-visible:outline-navy cursor-pointer"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>

              <ul className="mt-5 flex-1 space-y-1 overflow-y-auto pr-1">
                {navItems.map((item, index) => {
                  const isActive = activeSection === item.sectionId;
                  return (
                    <motion.li
                      key={item.sectionId}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, x: 16 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, x: 10 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : {
                            duration: 0.26,
                            delay: 0.04 + index * 0.04,
                            ease: "easeOut",
                          }
                      }
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item);
                          onClose();
                        }}
                        className={cn(
                          "group flex w-full items-center justify-between rounded-[10px] px-4 py-2.5 text-left font-serif text-xl font-medium transition-colors focus-visible:outline-2 focus-visible:outline-navy cursor-pointer",
                          isActive
                            ? "border border-tan/40 bg-beige text-deep-navy"
                            : "text-muted hover:bg-beige/60 hover:text-deep-navy",
                        )}
                      >
                        <span className="relative">
                          {item.label}
                          {isActive ? (
                            <span
                              aria-hidden="true"
                              className="mt-0.5 block h-[1.5px] w-full bg-tan"
                            />
                          ) : null}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full transition-colors",
                            isActive
                              ? "bg-tan"
                              : "bg-transparent group-hover:bg-sand/50",
                          )}
                        />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </div>

            <div className="shrink-0 space-y-3 border-t border-sand/40 pt-4">
              <button
                type="button"
                onClick={() => {
                  onNavigate({
                    label: "Contact Us",
                    href: "/#contact",
                    sectionId: "contact",
                  });
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-navy px-5 py-3 text-sm font-medium tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy focus-visible:outline-2 focus-visible:outline-navy"
              >
                Begin Your Musical Journey
              </button>
              {(() => {
                const primaryPhone =
                  contactQuick?.phone?.trim() || siteConfig.contact.phone;
                const secondaryPhone =
                  contactQuick?.altPhone?.trim() || siteConfig.contact.altPhone;
                const waHref = buildWhatsAppUrl(
                  contactQuick?.whatsappNumber?.trim() ||
                    siteConfig.contact.whatsappNumber,
                );
                const resolvedSocials =
                  socialLinks.length > 0
                    ? socialLinks
                    : [
                        {
                          id: "official-instagram",
                          platform: "instagram",
                          label: "Instagram",
                          handle: siteConfig.contact.instagramHandle,
                          url: siteConfig.contact.instagramUrl,
                        },
                      ];

                return (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {resolvedSocials.map((social) => (
                        <a
                          key={social.id}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          title={social.label}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-beige/70 text-brown transition-colors hover:border-tan hover:bg-tan hover:text-[#0C1629]"
                        >
                          <SocialPlatformIcon
                            platform={social.platform}
                            className="h-4 w-4"
                          />
                        </a>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <CallActionButton
                        primaryPhone={primaryPhone}
                        secondaryPhone={secondaryPhone}
                        academyName={branding?.academyName?.trim() || siteConfig.name}
                        variant="drawer"
                        label="Call"
                      />
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Chat on WhatsApp"
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#25D366]/45 bg-[#25D366]/12 px-3 text-xs font-medium text-[#1b8c45]"
                        >
                          <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                );
              })()}
            </div>
          </motion.nav>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
