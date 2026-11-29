"use client";

import { motion, useReducedMotion } from "framer-motion";

export interface WhyChooseUsItem {
  number: string;
  title: string;
  description: string;
}

export interface WhyChooseUsGridProps {
  items: readonly WhyChooseUsItem[];
}

export function WhyChooseUsGrid({ items }: WhyChooseUsGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
      {items.map((item, index) => (
        <motion.article
          key={item.number}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: 0.5,
            delay: prefersReducedMotion ? 0 : index * 0.08,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="group flex flex-col justify-between rounded-[14px] border border-sand bg-cream p-7 transition-all duration-200 ease-out hover:-translate-y-1.5 hover:border-tan/80 hover:bg-surface-elevated hover:shadow-elevated motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-9"
        >
          <div>
            <span
              aria-hidden="true"
              className="inline-block font-serif text-2xl font-medium tracking-wider text-brown/80 transition-colors duration-300 group-hover:text-brown"
            >
              {item.number}
            </span>

            <h3 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-deep-navy sm:text-[1.75rem]">
              {item.title}
            </h3>

            <p className="mt-3 text-base leading-relaxed text-muted">
              {item.description}
            </p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
