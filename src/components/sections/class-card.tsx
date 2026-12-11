"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Music,
  UserCheck,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";

export interface ClassCardItem {
  id: string;
  name: string;
  shortDescription?: string;
  description: string;
  images: string[];
  imageObjectPosition?: string;
  category?: string;
  level?: string;
  instructorName?: string;
  instrumentName?: string;
  instrumentDescription?: string;
  instrumentImage?: string;
  instrumentInfo?: string;
  duration?: string;
  schedule?: string;
  pricing?: string;
  enrollmentStatus?: "open" | "waitlist" | "full" | "closed";
  isMockup?: boolean;
}

export interface ClassCardProps {
  item: ClassCardItem;
  index: number;
}

const HOVER_ADVANCE_MS = 2400;
const SWIPE_THRESHOLD_PX = 36;

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

export function ClassCard({ item, index }: ClassCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);

  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const images = Array.from(
    new Set(
      [...item.images, item.instrumentImage].filter((s): s is string =>
        Boolean(s?.trim()),
      ),
    ),
  );
  const hasMultipleImages = images.length > 1;
  const headerBadgeLabel = item.category || item.instrumentName;
  const summaryText = item.shortDescription?.trim() || item.description;
  const hasInstrumentExtras = Boolean(
    item.instrumentDescription?.trim() || item.instrumentInfo?.trim(),
  );
  const hasExpandableDetails = Boolean(
    (item.shortDescription?.trim() &&
      item.description.trim() &&
      item.shortDescription.trim() !== item.description.trim()) ||
      hasInstrumentExtras,
  );

  // Detect whether the description actually overflows 4 lines
  useEffect(() => {
    const el = descriptionRef.current;
    if (!el || isExpanded) {
      return;
    }

    const checkOverflow = () => {
      setIsClamped(el.scrollHeight > el.clientHeight + 2);
    };

    checkOverflow();
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [item.description, isExpanded]);

  // Auto-advance slider gently on card hover when 2+ images exist
  useEffect(() => {
    if (!hasMultipleImages || !isHovered || prefersReducedMotion) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % images.length);
    }, HOVER_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [hasMultipleImages, isHovered, prefersReducedMotion, images.length, activeSlide]);

  const goToPrev = () => {
    setActiveSlide((prev) => (prev - 1 + images.length) % images.length);
  };

  const goToNext = () => {
    setActiveSlide((prev) => (prev + 1) % images.length);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!hasMultipleImages || touchStartXRef.current === null) {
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
      goToPrev();
    }
  };

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={
        prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
      }
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.5,
        delay: prefersReducedMotion ? 0 : Math.min(index, 5) * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex flex-col overflow-hidden rounded-[14px] border border-sand bg-surface-elevated shadow-soft transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-elevated motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {/* 1. Image or Image Slider */}
      <div
        onTouchStart={hasMultipleImages ? handleTouchStart : undefined}
        onTouchEnd={hasMultipleImages ? handleTouchEnd : undefined}
        className="relative aspect-[4/3] w-full overflow-hidden bg-beige"
      >
        {images.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-beige to-sand/70 text-brown/60">
            <Music aria-hidden="true" className="h-10 w-10" />
          </div>
        ) : images.length === 1 ? (
          <Image
            src={images[0]}
            alt={item.name}
            fill
            unoptimized={!isNextImageConfiguredSrc(images[0])}
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw"
            style={
              item.imageObjectPosition
                ? { objectPosition: item.imageObjectPosition }
                : undefined
            }
            className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <>
            {images.map((src, slideIndex) => {
              const isActive = slideIndex === activeSlide;
              return (
                <div
                  key={`${item.id}-slide-${slideIndex}`}
                  aria-hidden={!isActive}
                  className={cn(
                    "absolute inset-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none",
                    isActive ? "opacity-100 z-10" : "opacity-0 z-0",
                  )}
                >
                  <Image
                    src={src}
                    alt={`${item.name} — view ${slideIndex + 1}`}
                    fill
                    unoptimized={!isNextImageConfiguredSrc(src)}
                    loading="lazy"
                    sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw"
                    style={
                      item.imageObjectPosition
                        ? { objectPosition: item.imageObjectPosition }
                        : undefined
                    }
                    className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
              );
            })}

            {/* Subtle bottom vignette for dot legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#0C1629]/55 to-transparent"
            />

            {/* Slider Arrows */}
            <button
              type="button"
              onClick={goToPrev}
              aria-label={`Previous image for ${item.name}`}
              className="absolute left-3 top-1/2 z-30 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF6EE]/30 bg-[#0C1629]/60 text-[#FAF6EE] backdrop-blur-xs transition-all hover:bg-[#0C1629]/85 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label={`Next image for ${item.name}`}
              className="absolute right-3 top-1/2 z-30 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF6EE]/30 bg-[#0C1629]/60 text-[#FAF6EE] backdrop-blur-xs transition-all hover:bg-[#0C1629]/85 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>

            {/* Slider Dots */}
            <div
              role="group"
              aria-label={`${item.name} image gallery`}
              className="absolute bottom-1.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5"
            >
              {images.map((_, dotIndex) => {
                const isDotActive = dotIndex === activeSlide;
                return (
                  <button
                    key={`${item.id}-dot-${dotIndex}`}
                    type="button"
                    aria-current={isDotActive ? "true" : undefined}
                    aria-label={`View image ${dotIndex + 1} of ${images.length}`}
                    onClick={() => setActiveSlide(dotIndex)}
                    className="group/dot inline-flex h-8 items-center justify-center px-1 cursor-pointer focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-[#FAF6EE]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-200 motion-reduce:transition-none",
                        isDotActive
                          ? "w-5 bg-[#FAF6EE]"
                          : "w-1.5 bg-[#FAF6EE]/55 group-hover/dot:bg-[#FAF6EE]/85",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 2. Class Metadata, Name, Description & CTA */}
      <div className="flex flex-1 flex-col p-6">
        {(headerBadgeLabel || item.level || item.enrollmentStatus) ? (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            {headerBadgeLabel ? (
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brown">
                {headerBadgeLabel}
                {item.category && item.instrumentName && item.category !== item.instrumentName
                  ? ` · ${item.instrumentName}`
                  : ""}
              </span>
            ) : (
              <span />
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {item.level ? (
                <span className="inline-flex items-center rounded-full border border-sand bg-beige/80 px-2.5 py-0.5 text-[11px] font-medium text-deep-navy">
                  {item.level}
                </span>
              ) : null}

              {item.enrollmentStatus && item.enrollmentStatus !== "open" ? (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
                    item.enrollmentStatus === "waitlist"
                      ? "border-tan/50 bg-tan/18 text-brown"
                      : "border-sand bg-beige text-muted",
                  )}
                >
                  {item.enrollmentStatus === "full"
                    ? "Class Full"
                    : item.enrollmentStatus}
                </span>
              ) : item.enrollmentStatus === "open" ? (
                <span className="inline-flex items-center rounded-full border border-success/35 bg-success/10 px-2.5 py-0.5 text-[11px] font-medium text-success">
                  Enrollment Open
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        <h3 className="font-serif text-2xl font-semibold tracking-tight text-deep-navy">
          {item.name}
        </h3>

        {(item.instructorName || item.schedule || item.pricing) ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            {item.instructorName ? (
              <span className="inline-flex items-center gap-1.5 text-deep-navy/85">
                <UserCheck aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
                <span>{item.instructorName}</span>
              </span>
            ) : null}

            {item.schedule ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar aria-hidden="true" className="h-3.5 w-3.5 text-tan" />
                <span>{item.schedule}</span>
              </span>
            ) : null}

            {item.pricing ? (
              <span className="inline-flex items-center rounded-full border border-tan/40 bg-beige/65 px-2.5 py-0.5 font-medium text-deep-navy">
                {item.pricing}
              </span>
            ) : null}
          </div>
        ) : null}

        {(summaryText || hasInstrumentExtras) ? (
          <div className="mt-2.5 flex-1">
            <p
              ref={descriptionRef}
              className={cn(
                "text-sm leading-relaxed text-muted",
                !isExpanded ? "line-clamp-4" : null,
              )}
            >
              {isExpanded ? item.description || summaryText : summaryText}
            </p>

            {isExpanded && hasInstrumentExtras ? (
              <div className="mt-3 rounded-[10px] border border-sand/80 bg-beige/45 p-3 text-xs space-y-1">
                {item.instrumentName ? (
                  <p className="font-semibold uppercase tracking-[0.14em] text-brown">
                    Instrument: {item.instrumentName}
                  </p>
                ) : null}
                {item.instrumentDescription ? (
                  <p className="leading-relaxed text-deep-navy/90">
                    {item.instrumentDescription}
                  </p>
                ) : null}
                {item.instrumentInfo ? (
                  <p className="leading-relaxed text-muted">
                    {item.instrumentInfo}
                  </p>
                ) : null}
              </div>
            ) : null}

            {isClamped || isExpanded || hasExpandableDetails ? (
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded((prev) => !prev)}
                className="mt-2 inline-flex items-center text-xs font-medium tracking-wide text-brown transition-colors hover:text-deep-navy cursor-pointer"
              >
                {isExpanded ? "Show less" : "Read more"}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sand/75 pt-4">
          {item.duration ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-deep-navy/75">
              <Clock aria-hidden="true" className="h-3.5 w-3.5 text-tan" />
              <span>{item.duration}</span>
            </span>
          ) : (
            <span className="text-xs font-medium text-deep-navy/70">
              In-studio &amp; Online
            </span>
          )}

          <a
            href="#contact"
            onClick={(event) => {
              const target = document.getElementById("contact");
              if (target) {
                event.preventDefault();
                target.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }}
            aria-label={`Explore ${item.name} — enquire about demo session`}
            className="group/cta inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-navy transition-colors hover:text-brown focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <span>Explore Class</span>
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </motion.article>
  );
}
