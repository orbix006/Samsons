"use client";

import { useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import type { StoryMilestone } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface StoryTimelineProps {
  milestones: readonly StoryMilestone[];
}

interface TimelineItemProps {
  milestone: StoryMilestone;
  index: number;
  prefersReducedMotion: boolean;
}

function TimelineItem({
  milestone,
  index,
  prefersReducedMotion,
}: TimelineItemProps) {
  const rowRef = useRef<HTMLLIElement>(null);
  const isInView = useInView(rowRef, { once: true, amount: 0.28 });
  const shouldReveal = Boolean(prefersReducedMotion || isInView);
  const isEven = index % 2 === 0;
  const chapterNumber = String(index + 1).padStart(2, "0");

  const cardBlock = (
    <article
      className={cn(
        "group relative rounded-[14px] border border-sand/90 bg-surface-elevated/90 p-5 shadow-soft transition-all duration-300 ease-out motion-reduce:transition-none sm:p-7",
        "hover:-translate-y-0.5 hover:border-tan/75 hover:shadow-elevated motion-reduce:hover:translate-y-0",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-brown">
          {milestone.phase}
        </span>

        {/* Visible inline year marker on mobile & tablet */}
        <span className="inline-flex items-center rounded-full border border-tan/45 bg-beige/80 px-2.5 py-0.5 font-serif text-sm font-medium italic text-deep-navy lg:hidden">
          {milestone.year}
        </span>
      </div>

      <h4 className="mt-2.5 font-serif text-2xl font-semibold tracking-tight text-deep-navy sm:text-[1.65rem]">
        {milestone.title}
      </h4>

      <p className="mt-2.5 font-sans text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
        {milestone.description}
      </p>

      {milestone.image ? (
        <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-[10px] border border-sand bg-beige">
          <Image
            src={milestone.image.src}
            alt={milestone.image.alt}
            fill
            unoptimized={
              !milestone.image.src.startsWith("/") &&
              !milestone.image.src.includes(
                ".supabase.co/storage/v1/object/public/",
              )
            }
            sizes="(min-width: 1024px) 38vw, 88vw"
            style={
              milestone.image.objectPosition
                ? { objectPosition: milestone.image.objectPosition }
                : undefined
            }
            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </div>
      ) : null}
    </article>
  );

  const editorialDatePlate = (
    <div
      className={cn(
        "hidden lg:flex lg:flex-col lg:justify-center",
        isEven ? "lg:items-start lg:text-left" : "lg:items-end lg:text-right",
      )}
    >
      <span className="font-serif text-[2.25rem] font-medium italic leading-none tracking-tight text-deep-navy/85 xl:text-[2.65rem]">
        {milestone.year}
      </span>

      <div
        aria-hidden="true"
        className={cn(
          "mt-3.5 flex items-center gap-3",
          isEven ? "flex-row" : "flex-row-reverse",
        )}
      >
        <span className="h-px w-12 bg-tan/65" />
        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-tan">
          {chapterNumber}
        </span>
      </div>
    </div>
  );

  return (
    <motion.li
      ref={rowRef}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      animate={shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{
        duration: 0.55,
        delay: prefersReducedMotion ? 0 : 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group/row relative pl-10 sm:pl-12 lg:grid lg:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] lg:items-center lg:gap-8 lg:pl-0"
    >
      {/* Mobile / Tablet Timeline Node Marker */}
      <div
        aria-hidden="true"
        className="absolute left-0 top-6 flex h-7 w-7 items-center justify-center rounded-full border border-tan/65 bg-cream shadow-soft transition-colors duration-300 group-hover/row:border-tan sm:left-1 lg:hidden"
      >
        <span className="h-2 w-2 rounded-full bg-deep-navy transition-transform duration-300 group-hover/row:scale-125 group-hover/row:bg-brown" />
      </div>

      {/* Desktop Left Column */}
      <div className="hidden lg:block">
        {isEven ? cardBlock : editorialDatePlate}
      </div>

      {/* Desktop Centered Timeline Node Marker */}
      <div
        aria-hidden="true"
        className="hidden lg:flex lg:justify-center"
      >
        <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-tan/75 bg-cream shadow-soft transition-all duration-300 group-hover/row:scale-110 group-hover/row:border-tan group-hover/row:ring-4 group-hover/row:ring-tan/15">
          <span className="h-2.5 w-2.5 rounded-full bg-deep-navy transition-colors duration-300 group-hover/row:bg-tan" />
        </div>
      </div>

      {/* Desktop Right Column */}
      <div className="hidden lg:block">
        {isEven ? editorialDatePlate : cardBlock}
      </div>

      {/* Mobile / Tablet Single-Column Card */}
      <div className="lg:hidden">{cardBlock}</div>
    </motion.li>
  );
}

/**
 * Responsive editorial timeline telling the academy's chronological story
 * without fabricated statistics or animated numeric counters.
 */
export function StoryTimeline({ milestones }: StoryTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.8", "end 0.55"],
  });

  const spineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} className="relative mx-auto max-w-5xl">
      {/* Vertical Spine — Left-aligned on mobile/tablet, centered on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-[13px] top-6 w-px bg-sand sm:left-[17px] lg:left-1/2 lg:-translate-x-px"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? { scaleY: 1, transformOrigin: "top" }
              : { scaleY: spineScaleY, transformOrigin: "top" }
          }
          className="h-full w-full bg-gradient-to-b from-tan via-tan/80 to-tan/40 will-change-transform"
        />
      </div>

      <ol
        aria-label="Academy story timeline"
        className="relative space-y-8 sm:space-y-10 lg:space-y-14"
      >
        {milestones.map((milestone, index) => (
          <TimelineItem
            key={milestone.id}
            milestone={milestone}
            index={index}
            prefersReducedMotion={prefersReducedMotion}
          />
        ))}
      </ol>
    </div>
  );
}