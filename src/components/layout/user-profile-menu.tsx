"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogOut, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/lib/auth/actions";
import { siteConfig } from "@/lib/config/site";

export interface UserProfileMenuProps {
  isAdmin: boolean;
  email?: string | null;
  onOpenChange?: (open: boolean) => void;
}

export function UserProfileMenu({
  isAdmin,
  email,
  onOpenChange,
}: UserProfileMenuProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updateOpen = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        onOpenChange?.(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => updateOpen(!isOpen)}
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-navy/35 bg-transparent text-deep-navy transition-all duration-200 motion-reduce:transition-none hover:scale-105 hover:border-tan hover:bg-tan/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:h-[42px] sm:w-[42px] cursor-pointer"
      >
        <User aria-hidden="true" className="h-[18px] w-[18px]" />
      </button>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            role="menu"
            aria-label="Account menu"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.97 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 6, scale: 0.97 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.16,
              ease: "easeOut",
            }}
            className="absolute right-0 mt-2.5 w-56 origin-top-right rounded-[14px] border border-sand bg-cream p-1.5 shadow-elevated"
          >
            {email ? (
              <div className="border-b border-sand/80 px-3 py-2">
                <p className="truncate text-xs font-medium text-deep-navy">
                  {email}
                </p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-brown">
                  {isAdmin ? "Administrator" : "Member"}
                </p>
              </div>
            ) : null}

            <div className="py-1">
              {isAdmin ? (
                <Link
                  href={siteConfig.routes.admin}
                  role="menuitem"
                  onClick={() => updateOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium text-deep-navy transition-colors hover:bg-beige/80"
                >
                  <ShieldCheck aria-hidden="true" className="h-4 w-4 text-brown" />
                  <span>Admin Panel</span>
                </Link>
              ) : null}

              <form action={logoutAction}>
                <button
                  type="submit"
                  role="menuitem"
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-sm font-medium text-deep-navy transition-colors hover:bg-beige/80 cursor-pointer"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4 text-brown" />
                  <span>Sign Out</span>
                </button>
              </form>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
