"use client";

import { useEffect, useRef, type RefObject } from "react";

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = container.querySelectorAll<HTMLElement>(
    'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
  );

  return Array.from(candidates).filter((element) => {
    if (element.hasAttribute("disabled")) {
      return false;
    }
    if (element.getAttribute("tabindex") === "-1") {
      return false;
    }
    if (element.closest('[aria-hidden="true"]') || element.closest("[hidden]")) {
      return false;
    }
    return true;
  });
}

export interface UseAccessibleModalOptions {
  isOpen: boolean;
  onClose: () => void;
  dialogRef: RefObject<HTMLElement | null>;
  restoreFocusToRef?: RefObject<HTMLElement | null>;
}

/**
 * Provides WCAG-compliant modal behaviour: locks `body` / `html` scrolling,
 * moves focus into the dialog, traps `Tab` navigation, closes on `Escape`,
 * and restores focus when closed.
 */
export function useAccessibleModal({
  isOpen,
  onClose,
  dialogRef,
  restoreFocusToRef,
}: UseAccessibleModalOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const restoreTarget =
          restoreFocusToRef?.current ?? previousFocusRef.current;
        previousFocusRef.current = null;
        if (restoreTarget && document.contains(restoreTarget)) {
          restoreTarget.focus({ preventScroll: true });
        }
      }
      return;
    }

    wasOpenRef.current = true;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const dialogEl = dialogRef.current;
      const focusable = getFocusableElements(dialogEl);
      if (focusable.length === 0) {
        event.preventDefault();
        dialogEl.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (
          active === first ||
          active === dialogEl ||
          !(active instanceof Node) ||
          !dialogEl.contains(active)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        active === last ||
        !(active instanceof Node) ||
        !dialogEl.contains(active)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen, onClose, dialogRef, restoreFocusToRef]);
}
