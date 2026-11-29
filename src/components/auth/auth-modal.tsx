"use client";

import { useId, useRef, type RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { AuthCard, type AuthTab } from "@/components/auth/auth-card";
import { useAccessibleModal } from "@/hooks";

export interface AuthModalProps {
  isOpen: boolean;
  initialTab?: AuthTab;
  onClose: () => void;
  restoreFocusToRef?: RefObject<HTMLElement | null>;
}

/**
 * Centered floating modal dialog rendering only the existing `AuthCard` form
 * over a blurred deep-navy backdrop while leaving the homepage intact behind it.
 * Portaled into `document.body` so header transforms never clip the overlay.
 */
export function AuthModal({
  isOpen,
  initialTab = "login",
  onClose,
  restoreFocusToRef,
}: AuthModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const descriptionId = useId();

  useAccessibleModal({
    isOpen,
    onClose,
    dialogRef,
    restoreFocusToRef,
  });

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="auth-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.24 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/65 p-3.5 backdrop-blur-[4px] sm:p-6"
        >
          <motion.div
            key="auth-modal-card"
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
            className="relative z-10 max-h-[90dvh] w-full max-w-[500px] overflow-x-hidden overflow-y-auto rounded-[16px] border border-tan/60 bg-cream p-5 text-deep-navy shadow-[0_18px_40px_-18px_rgba(12,22,41,0.32)] outline-none sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="absolute right-4 top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-tan/65 bg-beige/75 text-deep-navy transition-colors duration-200 motion-reduce:transition-none hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-navy sm:right-5 sm:top-5"
            >
              <X aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
            </button>

            <AuthCard
              key={initialTab}
              variant="modal"
              initialTab={initialTab}
              headingAs="h2"
              headingId={headingId}
              descriptionId={descriptionId}
              onAuthSuccess={onClose}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
