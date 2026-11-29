"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { AcademyLogo } from "@/components/auth/academy-logo";
import type { NavItem } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: readonly NavItem[];
  activeSection: string;
  onNavigate: (item: NavItem) => void;
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  navItems,
  activeSection,
  onNavigate,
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
            <div>
              <div className="flex items-center justify-between border-b border-sand pb-5">
                <AcademyLogo
                  tone="auto"
                  variant="compact"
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

              <ul className="mt-8 space-y-2">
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
                              delay: 0.06 + index * 0.05,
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
                          "group flex w-full items-center justify-between rounded-[10px] px-4 py-3.5 text-left font-serif text-2xl font-medium transition-colors focus-visible:outline-2 focus-visible:outline-navy cursor-pointer",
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
                              className="mt-1 block h-[1.5px] w-full bg-tan"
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

            <div className="border-t border-sand/20 pt-5 text-xs tracking-[0.18em] uppercase text-sand/75">
              Conservatory &amp; Private Studio
            </div>
          </motion.nav>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
