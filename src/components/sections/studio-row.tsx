"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Music } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";

export interface StudioRowItem {
  id: string;
  header: string;
  subheading: string | null;
  description: string | null;
  safeLink: string | null;
  thumbnailUrl: string | null;
  facilities?: readonly string[];
  sampleDetail?: string;
  actionLabel?: string;
  actionAnchor?: string;
  isMockup?: boolean;
}

export interface StudioRowProps {
  item: StudioRowItem;
  index: number;
}

export function StudioRow({ item, index }: StudioRowProps) {
  const prefersReducedMotion = useReducedMotion();
  const isImageRight = index % 2 === 1;
  const subheading = item.subheading?.trim();

  const imageInner = (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-sand bg-beige shadow-soft transition-shadow duration-200 hover:shadow-elevated motion-reduce:transition-none">
      {item.thumbnailUrl ? (
        <Image
          src={item.thumbnailUrl}
          alt={item.header}
          fill
          unoptimized={
            !item.thumbnailUrl.startsWith("/") &&
            !item.thumbnailUrl.includes(".supabase.co/storage/v1/object/public/")
          }
          sizes="(min-width: 1024px) 46vw, 100vw"
          className={cn(
            "object-cover object-center",
            prefersReducedMotion
              ? null
              : "transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
          )}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-beige to-sand/70 text-brown/60">
          <Music aria-hidden="true" className="h-12 w-12" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep-navy/25 via-transparent to-transparent"
      />

      {item.safeLink ? (
        <span
          aria-hidden="true"
          className="absolute bottom-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-cream/95 text-deep-navy shadow-soft transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
        >
          <ArrowUpRight className="h-4 w-4 text-brown" />
        </span>
      ) : null}
    </div>
  );

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14"
    >
      {/* Thumbnail Image — stacks above text on mobile; alternates left/right on desktop */}
      <div
        className={cn(
          "lg:col-span-6",
          isImageRight ? "lg:order-2" : "lg:order-1",
        )}
      >
        {item.safeLink ? (
          <a
            href={item.safeLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Learn more about ${item.header}`}
            className="block focus-visible:rounded-[14px]"
          >
            {imageInner}
          </a>
        ) : (
          imageInner
        )}
      </div>

      {/* Editorial Copy */}
      <div
        className={cn(
          "lg:col-span-6 space-y-4",
          isImageRight ? "lg:order-1" : "lg:order-2",
        )}
      >
        {(subheading || item.sampleDetail) ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {subheading ? (
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brown">
                {subheading}
              </p>
            ) : null}
          </div>
        ) : null}

        <h3 className="font-serif text-3xl font-semibold leading-[1.12] tracking-tight text-deep-navy sm:text-4xl">
          {item.header}
        </h3>

        {item.description ? (
          <p className="text-base leading-relaxed text-muted">
            {item.description}
          </p>
        ) : null}

        {item.facilities && item.facilities.length > 0 ? (
          <ul
            aria-label={`${item.header} facilities`}
            className="flex flex-wrap gap-2 pt-1"
          >
            {item.facilities.map((facility) => (
              <li
                key={facility}
                className="rounded-full border border-sand bg-beige/75 px-3 py-1 text-xs font-medium text-deep-navy/85"
              >
                {facility}
              </li>
            ))}
          </ul>
        ) : null}

        {item.safeLink ? (
          <div className="pt-2">
            <a
              href={item.safeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group/link inline-flex flex-col items-start text-sm font-medium text-navy transition-colors hover:text-brown"
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{item.actionLabel ?? "Learn More"}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                />
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[1.5px] w-full origin-left scale-x-50 bg-brown transition-transform duration-300 ease-out group-hover/link:scale-x-100"
              />
            </a>
          </div>
        ) : item.actionAnchor ? (
          <div className="pt-2">
            <a
              href={`#${item.actionAnchor}`}
              onClick={(event) => {
                const target = document.getElementById(item.actionAnchor ?? "");
                if (target) {
                  event.preventDefault();
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              className="group/link inline-flex flex-col items-start text-sm font-medium text-navy transition-colors hover:text-brown"
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{item.actionLabel ?? "Enquire About Studio"}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-0.5"
                />
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[1.5px] w-full origin-left scale-x-50 bg-brown transition-transform duration-300 ease-out group-hover/link:scale-x-100"
              />
            </a>
          </div>
        ) : null}
      </div>
    </motion.article>
  );
}
