"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils/cn";

export interface PhilosophyPillarItem {
  number: string;
  title: string;
  quote: string;
}

export interface PhilosophyPillarProps {
  pillar: PhilosophyPillarItem;
  index: number;
  className?: string;
}

export function PhilosophyPillar({
  pillar,
  index,
  className,
}: PhilosophyPillarProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.5,
        delay: prefersReducedMotion ? 0 : 0.1 + index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn("flex flex-col items-center text-center", className)}
    >
      <span
        aria-hidden="true"
        className="font-serif text-sm font-medium tracking-[0.22em] text-tan"
      >
        {pillar.number}
      </span>

      <h3 className="mt-2.5 text-xs font-semibold uppercase tracking-[0.24em] text-navy">
        {pillar.title}
      </h3>

      <p className="mt-3 max-w-[240px] text-sm leading-relaxed text-muted">
        {pillar.quote}
      </p>
    </motion.article>
  );
}
