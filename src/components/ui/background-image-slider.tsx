"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";

export interface BackgroundSlide {
  src: string;
  alt: string;
  objectPosition?: string;
}

export interface BackgroundImageSliderProps {
  slides: readonly BackgroundSlide[];
  tone?: "light" | "dark";
  intervalMs?: number;
  overlayClassName?: string;
  imageOpacityClassName?: string;
  className?: string;
}

/**
 * Reusable, reduced-motion-aware atmospheric background image slider.
 * Uses GPU-composited crossfades and slow scale drift while pausing timers
 * when scrolled offscreen so foreground content remains crisp and readable.
 */
export function BackgroundImageSlider({
  slides,
  tone = "dark",
  intervalMs = 6800,
  overlayClassName,
  imageOpacityClassName,
  className,
}: BackgroundImageSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { amount: 0.05 });
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState(0);

  const slideCount = slides.length;

  useEffect(() => {
    if (prefersReducedMotion || !isInView || slideCount <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isInView, slideCount, intervalMs]);

  if (slideCount === 0) {
    return null;
  }

  const effectiveIndex = prefersReducedMotion ? 0 : activeIndex;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-0 overflow-hidden select-none",
        className,
      )}
    >
      {/* Crossfading photographic layer */}
      <div
        className={cn(
          "absolute inset-0",
          imageOpacityClassName ??
            (tone === "dark" ? "opacity-35" : "opacity-25"),
        )}
      >
        {slides.map((slide, index) => {
          const isActive = index === effectiveIndex;
          return (
            <div
              key={`${slide.src}-${index}`}
              className={cn(
                "absolute inset-0 transition-opacity duration-[1600ms] ease-in-out motion-reduce:transition-none",
                isActive ? "opacity-100" : "opacity-0",
              )}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                loading="lazy"
                quality={75}
                sizes="100vw"
                style={{
                  objectPosition: slide.objectPosition ?? "center center",
                  transform:
                    isActive && !prefersReducedMotion
                      ? "scale(1.06)"
                      : "scale(1)",
                  transition: prefersReducedMotion
                    ? "none"
                    : `transform ${intervalMs + 1400}ms ease-out`,
                }}
                className="object-cover will-change-transform"
              />
            </div>
          );
        })}
      </div>

      {/* Tone-calibrated scrim overlay preserving strict WCAG text readability */}
      <div
        className={cn(
          "absolute inset-0",
          overlayClassName ??
            (tone === "dark"
              ? "bg-gradient-to-b from-deep-navy/88 via-deep-navy/75 to-deep-navy/90"
              : "bg-gradient-to-b from-cream/92 via-cream/80 to-cream/92"),
        )}
      />
    </div>
  );
}