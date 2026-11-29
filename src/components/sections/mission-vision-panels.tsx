"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils/cn";

export interface PurposePanelItem {
  number: string;
  label: string;
  title: string;
  description: string;
  theme: "cream" | "navy";
}

export interface MissionVisionPanelsProps {
  panels: readonly PurposePanelItem[];
}

export function MissionVisionPanels({ panels }: MissionVisionPanelsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
      {panels.map((panel, index) => {
        const isNavy = panel.theme === "navy";

        return (
          <motion.article
            key={panel.label}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={
              prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
            }
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.52,
              delay: prefersReducedMotion ? 0 : index * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn(
              "group relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-[14px] border p-8 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-elevated motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:min-h-[320px] sm:p-10 lg:p-12",
              isNavy
                ? "border-tan/35 bg-[#0A1324] text-[#FAF6EE]"
                : "border-sand bg-surface-elevated text-deep-navy hover:border-tan/80",
            )}
          >
            {/* Subtle Decorative Outlined Number */}
            <span
              aria-hidden="true"
              style={{
                WebkitTextStroke: isNavy
                  ? "1px rgba(226, 213, 188, 0.22)"
                  : "1px color-mix(in oklab, var(--theme-deep-navy) 18%, transparent)",
              }}
              className="pointer-events-none absolute right-6 top-5 select-none font-serif text-7xl font-semibold leading-none text-transparent sm:right-8 sm:top-6 sm:text-8xl"
            >
              {panel.number}
            </span>

            <div className="relative z-10 max-w-lg">
              <p
                className={cn(
                  "text-xs font-medium uppercase tracking-[0.22em]",
                  isNavy ? "text-tan" : "text-brown",
                )}
              >
                {panel.label}
              </p>

              <h3
                className={cn(
                  "mt-5 font-serif text-3xl font-semibold tracking-tight sm:text-4xl",
                  isNavy ? "text-[#FAF6EE]" : "text-deep-navy",
                )}
              >
                {panel.title}
              </h3>

              <p
                className={cn(
                  "mt-4 text-base leading-relaxed sm:text-[1.0625rem]",
                  isNavy ? "text-[#E2D5BC]/90" : "text-muted",
                )}
              >
                {panel.description}
              </p>
            </div>

            {/* Thin Brown Accent Line Animating Into View on Hover */}
            <div className="relative z-10 mt-8 pt-2">
              <div
                aria-hidden="true"
                className={cn(
                  "h-[1.5px] w-full overflow-hidden",
                  isNavy ? "bg-sand/15" : "bg-sand/70",
                )}
              >
                <span
                  className={cn(
                    "block h-full w-full origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100",
                    isNavy ? "bg-tan" : "bg-brown",
                  )}
                />
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
