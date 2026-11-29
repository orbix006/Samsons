"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { useLoaderState } from "@/components/layout/loader-context";

/**
 * Minimal editorial page-load curtain with a 0-100% counter, subtle progress
 * bar, brief hold at 100%, and upward curtain reveal.
 *
 * Uses a Framer Motion value + direct DOM textContent/transform updates so the
 * percentage counter never triggers React re-renders.
 */
export function PageLoader() {
  const { isHeroReady, markHeroReady } = useLoaderState();
  const prefersReducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState(() => !isHeroReady);

  const progress = useMotionValue(0);
  const counterRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    if (prefersReducedMotion) {
      const frame = window.requestAnimationFrame(() => {
        setIsVisible(false);
        markHeroReady();
      });
      return () => window.cancelAnimationFrame(frame);
    }

    let cancelled = false;
    let holdTimer: number | undefined;
    let currentControls: ReturnType<typeof animate> | null = null;

    const unsubscribe = progress.on("change", (latest) => {
      const clamped = Math.min(100, Math.max(0, Math.round(latest)));
      if (counterRef.current) {
        counterRef.current.textContent = String(clamped);
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${latest / 100})`;
      }
    });

    const finishToHundred = () => {
      if (cancelled) return;
      currentControls?.stop();
      currentControls = animate(progress, 100, {
        duration: 0.32,
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => {
          if (cancelled) return;
          holdTimer = window.setTimeout(() => {
            if (!cancelled) {
              setIsVisible(false);
            }
          }, 180);
        },
      });
    };

    // Sweep smoothly toward 88% immediately, then finish to 100% once document is ready.
    currentControls = animate(progress, 88, {
      duration: 0.68,
      ease: [0.22, 1, 0.36, 1],
      onComplete: () => {
        if (cancelled) return;
        if (document.readyState === "complete") {
          finishToHundred();
        }
      },
    });

    const handleWindowLoad = () => {
      finishToHundred();
    };

    // Guarantee the loader never stalls unnecessarily even if a subresource is slow.
    const safetyTimer = window.setTimeout(finishToHundred, 1200);

    if (document.readyState !== "complete") {
      window.addEventListener("load", handleWindowLoad, { once: true });
    }

    return () => {
      cancelled = true;
      currentControls?.stop();
      unsubscribe();
      window.clearTimeout(safetyTimer);
      if (holdTimer !== undefined) {
        window.clearTimeout(holdTimer);
      }
      window.removeEventListener("load", handleWindowLoad);
    };
  }, [isVisible, prefersReducedMotion, progress, markHeroReady]);

  return (
    <AnimatePresence onExitComplete={markHeroReady}>
      {isVisible ? (
        <motion.div
          key="academy-curtain-loader"
          role="status"
          aria-label="Loading Samson Music Academy"
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.62, ease: [0.76, 0, 0.24, 1] }
          }
          className="academy-loader-curtain fixed inset-0 z-50 flex flex-col items-center justify-between bg-cream px-6 py-10 text-deep-navy pointer-events-none"
        >
          {/* Top hairline spacer */}
          <div className="text-[11px] uppercase tracking-[0.28em] text-brown">
            Conservatory &amp; Studio
          </div>

          {/* Centered Academy Logo & Progress */}
          <div className="flex flex-col items-center text-center">
            <AcademyLogo
              tone="auto"
              variant="primary"
              asLink={false}
              priority
              imageClassName="h-14 w-auto sm:h-16"
            />

            {/* Subtle Progress Indicator */}
            <div className="mt-7 h-[1.5px] w-48 overflow-hidden rounded-full bg-sand sm:w-56">
              <div
                ref={barRef}
                style={{ transform: "scaleX(0)", transformOrigin: "left" }}
                className="h-full w-full bg-tan will-change-transform"
              />
            </div>

            {/* Percentage Counter (0 to 100) */}
            <p className="mt-4 font-serif text-2xl font-medium tabular-nums tracking-wider text-deep-navy sm:text-3xl">
              <span ref={counterRef}>0</span>
              <span className="ml-0.5 text-lg text-tan">%</span>
            </p>
          </div>

          {/* Bottom spacer */}
          <div className="text-[11px] uppercase tracking-[0.24em] text-muted">
            Preparing Recital Space
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
