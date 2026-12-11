"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import { Eyebrow } from "@/components/ui";
import {
  getDefaultAboutContent,
  type CmsAboutContent,
} from "@/lib/cms/defaults";

export interface AboutAnimatedContentProps {
  academyName: string;
  content?: CmsAboutContent;
}

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

export function AboutAnimatedContent({
  academyName,
  content,
}: AboutAnimatedContentProps) {
  const defaults = getDefaultAboutContent();
  const cms = content ?? defaults;
  void academyName;

  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateMatch = () => setIsDesktop(mediaQuery.matches);
    updateMatch();
    mediaQuery.addEventListener("change", updateMatch);
    return () => mediaQuery.removeEventListener("change", updateMatch);
  }, []);

  const enableParallax = isDesktop && !prefersReducedMotion;
  const shouldReveal = Boolean(prefersReducedMotion || isInView);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const largeImageY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const smallImageY = useTransform(scrollYProgress, [0, 1], [34, -34]);

  const headingLines = [
    { key: "about-line-1", content: cms.headingLine1 },
    {
      key: "about-line-2",
      content: (
        <span className="italic font-medium text-brown">
          {cms.headingAccent}
        </span>
      ),
    },
  ];

  const paragraphs =
    cms.paragraphs.length > 0 ? cms.paragraphs : defaults.paragraphs;
  const highlightStatement =
    cms.highlightStatement?.trim() || defaults.highlightStatement;
  const supportingPoints =
    cms.supportingPoints && cms.supportingPoints.length > 0
      ? cms.supportingPoints
      : defaults.supportingPoints ?? [];

  const primaryImg = cms.images[0] ?? defaults.images[0];
  const secondaryImg = cms.images[1] ?? defaults.images[1];
  const tertiaryImg = cms.images[2] ?? defaults.images[2];

  return (
    <div className="space-y-14 sm:space-y-16">
      <div
        ref={containerRef}
        className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16"
      >
      {/* Left Column: Editorial Text */}
      <div className="lg:col-span-6 space-y-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={
            shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
          }
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Eyebrow>{cms.eyebrow}</Eyebrow>
        </motion.div>

        <h2
          id="about-heading"
          className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-deep-navy sm:text-5xl lg:text-[3.25rem]"
        >
          {headingLines.map((line, index) => (
            <span key={line.key} className="block overflow-hidden pb-1">
              <motion.span
                className="block"
                initial={
                  prefersReducedMotion ? false : { y: "105%", opacity: 0 }
                }
                animate={
                  shouldReveal
                    ? { y: "0%", opacity: 1 }
                    : { y: "105%", opacity: 0 }
                }
                transition={{
                  duration: 0.6,
                  delay: shouldReveal ? 0.08 + index * 0.1 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {line.content}
              </motion.span>
            </span>
          ))}
        </h2>

        <div className="space-y-4 pt-1">
          {paragraphs.map((paragraph, index) => (
            <motion.p
              key={index}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={
                shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
              }
              transition={{
                duration: 0.52,
                delay: shouldReveal ? 0.22 + index * 0.1 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-base leading-relaxed text-muted sm:text-[1.0625rem]"
            >
              {paragraph}
            </motion.p>
          ))}

          {highlightStatement ? (
            <motion.blockquote
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={
                shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
              }
              transition={{
                duration: 0.52,
                delay: shouldReveal ? 0.45 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="border-l-2 border-tan pl-4 pt-1 font-serif text-xl font-medium italic leading-snug text-deep-navy sm:text-2xl"
            >
              &ldquo;{highlightStatement}&rdquo;
            </motion.blockquote>
          ) : null}
        </div>
      </div>

      {/* Right Column: Asymmetric Multi-Frame Editorial Collage */}
      <div className="lg:col-span-6">
        <div className="relative mx-auto max-w-lg pb-4 lg:ml-auto lg:mr-0">
          {/* Subtle Beige Architectural Backdrop Accent */}
          <div
            aria-hidden="true"
            className="absolute -top-4 right-4 bottom-20 left-6 rounded-[14px] border border-sand/85 bg-beige/70 sm:left-10"
          />

          {/* Frame 1: Primary Tall Portrait — Mentor Guiding Young Pianist */}
          <motion.div
            style={enableParallax ? { y: largeImageY } : undefined}
            className="group relative z-10 w-[82%] sm:w-[76%] overflow-hidden rounded-[14px] border border-sand bg-beige shadow-elevated will-change-transform"
          >
            <motion.div
              initial={
                prefersReducedMotion ? false : { opacity: 0, scale: 1.07 }
              }
              animate={
                shouldReveal
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 1.07 }
              }
              transition={{
                duration: 0.85,
                delay: shouldReveal ? 0.12 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative aspect-[4/5] w-full"
            >
              <Image
                src={primaryImg.src}
                alt={primaryImg.alt}
                fill
                unoptimized={!isNextImageConfiguredSrc(primaryImg.src)}
                sizes="(min-width: 1024px) 34vw, 76vw"
                style={
                  primaryImg.objectPosition
                    ? { objectPosition: primaryImg.objectPosition }
                    : undefined
                }
                className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </motion.div>
          </motion.div>

          {/* Frame 2: Overlapping Landscape Detail */}
          {secondaryImg ? (
            <motion.div
              style={enableParallax ? { y: smallImageY } : undefined}
              className="group relative z-20 -mt-24 ml-auto w-[62%] sm:-mt-32 sm:w-[58%] overflow-hidden rounded-[14px] border-4 border-cream bg-beige shadow-elevated will-change-transform"
            >
              <motion.div
                initial={
                  prefersReducedMotion ? false : { opacity: 0, scale: 1.08 }
                }
                animate={
                  shouldReveal
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 1.08 }
                }
                transition={{
                  duration: 0.85,
                  delay: shouldReveal ? 0.24 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative aspect-[4/3] w-full"
              >
                <Image
                  src={secondaryImg.src}
                  alt={secondaryImg.alt}
                  fill
                  unoptimized={!isNextImageConfiguredSrc(secondaryImg.src)}
                  loading="lazy"
                  sizes="(min-width: 1024px) 26vw, 58vw"
                  style={
                    secondaryImg.objectPosition
                      ? { objectPosition: secondaryImg.objectPosition }
                      : undefined
                  }
                  className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </motion.div>
            </motion.div>
          ) : null}

          {/* Frame 3: Offset Lower Accent */}
          {tertiaryImg ? (
            <motion.div
              initial={
                prefersReducedMotion ? false : { opacity: 0, y: 18 }
              }
              animate={
                shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }
              }
              transition={{
                duration: 0.75,
                delay: shouldReveal ? 0.32 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group relative z-30 -mt-10 ml-3 w-[46%] sm:-mt-14 sm:ml-6 sm:w-[42%] overflow-hidden rounded-[12px] border-4 border-cream bg-beige shadow-soft transition-shadow duration-300 hover:shadow-elevated"
            >
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src={tertiaryImg.src}
                  alt={tertiaryImg.alt}
                  fill
                  unoptimized={!isNextImageConfiguredSrc(tertiaryImg.src)}
                  loading="lazy"
                  sizes="(min-width: 1024px) 18vw, 44vw"
                  style={
                    tertiaryImg.objectPosition
                      ? { objectPosition: tertiaryImg.objectPosition }
                      : undefined
                  }
                  className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
            </motion.div>
          ) : null}
        </div>
      </div>
      </div>

      {supportingPoints.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 border-t border-sand/80 pt-10 md:grid-cols-3 lg:gap-8">
          {supportingPoints.map((point, idx) => (
            <motion.article
              key={`${point.title}-${idx}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={
                shouldReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }
              }
              transition={{
                duration: 0.5,
                delay: shouldReveal ? 0.25 + idx * 0.08 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="rounded-[14px] border border-sand/90 bg-surface-elevated/90 p-6 shadow-soft"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                0{idx + 1}
              </p>
              <h3 className="mt-2 font-serif text-xl font-semibold tracking-tight text-deep-navy">
                {point.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {point.description}
              </p>
            </motion.article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
