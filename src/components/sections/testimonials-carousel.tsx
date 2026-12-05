"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import type { TestimonialItem } from "@/lib/config/testimonials";
import { cn } from "@/lib/utils/cn";

export interface TestimonialsCarouselProps {
  items: readonly TestimonialItem[];
}

const AUTO_ADVANCE_MS = 7000;
const SWIPE_THRESHOLD_PX = 36;

export function TestimonialsCarousel({ items }: TestimonialsCarouselProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const count = items.length;

  const goToPrevious = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Auto-advance every 7 seconds unless paused or reduced motion is preferred
  useEffect(() => {
    if (count <= 1 || isPaused || prefersReducedMotion) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [count, isPaused, prefersReducedMotion, activeIndex]);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || count <= 1) {
      return;
    }

    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== "number") {
      return;
    }

    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX <= -SWIPE_THRESHOLD_PX) {
      goToNext();
    } else if (deltaX >= SWIPE_THRESHOLD_PX) {
      goToPrevious();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    }
  };

  if (count === 0) {
    return null;
  }

  const safeIndex = activeIndex % count;
  const activeItem = items[safeIndex];
  const authorDisplay =
    activeItem.relationship &&
    !activeItem.authorLabel
      .toLowerCase()
      .includes(activeItem.relationship.toLowerCase())
      ? `${activeItem.authorLabel} · ${activeItem.relationship}`
      : activeItem.authorLabel;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Student testimonials"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="mx-auto max-w-3xl"
    >
      <div className="relative overflow-hidden rounded-[14px] border border-sand bg-cream px-6 py-10 shadow-soft sm:px-12 sm:py-14">
        {/* Decorative Quotation Mark */}
        <span
          aria-hidden="true"
          className="mx-auto mb-3 block text-center font-serif text-6xl leading-none text-tan/65 select-none sm:text-7xl"
        >
          &ldquo;
        </span>

        {/* Slide Content */}
        <div
          aria-live={isPaused ? "polite" : "off"}
          aria-atomic="true"
          className="min-h-[190px] sm:min-h-[170px] flex items-center justify-center"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.figure
              key={activeItem.id}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.35,
                ease: "easeInOut",
              }}
              className="mx-auto max-w-2xl text-center"
            >
              <blockquote>
                <p className="font-serif text-2xl font-normal leading-snug tracking-tight text-deep-navy sm:text-3xl lg:text-[2.1rem]">
                  {activeItem.quote}
                </p>
              </blockquote>

              <figcaption className="mt-7 flex flex-col items-center gap-1.5">
                {activeItem.avatarUrl ? (
                  <div className="relative mb-1 h-11 w-11 overflow-hidden rounded-full border border-tan/55 bg-beige shadow-xs">
                    <Image
                      src={activeItem.avatarUrl}
                      alt={activeItem.authorLabel}
                      fill
                      unoptimized={
                        !activeItem.avatarUrl.startsWith("/") &&
                        !activeItem.avatarUrl.includes(
                          ".supabase.co/storage/v1/object/public/",
                        )
                      }
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <span className="text-sm font-medium text-deep-navy">
                  {authorDisplay}
                </span>
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-brown">
                  {activeItem.instrument}
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        {/* Arrow & Dot Controls */}
        {count > 1 ? (
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-sand/80 pt-6">
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous testimonial"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-beige/60 text-navy transition-colors duration-200 hover:border-brown/50 hover:bg-beige motion-reduce:transition-none cursor-pointer"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>

            <div
              role="group"
              aria-label="Choose testimonial"
              className="flex items-center gap-0.5"
            >
              {items.map((item, index) => {
                const isSelected = index === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    aria-label={`Show testimonial ${index + 1} of ${count}`}
                    onClick={() => setActiveIndex(index)}
                    className="group inline-flex h-8 items-center justify-center px-1.5 cursor-pointer focus-visible:rounded-full"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 rounded-full transition-all duration-200 motion-reduce:transition-none",
                        isSelected
                          ? "w-7 bg-brown"
                          : "w-2 bg-sand group-hover:bg-tan",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next testimonial"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-beige/60 text-navy transition-colors duration-200 hover:border-brown/50 hover:bg-beige motion-reduce:transition-none cursor-pointer"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
