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

export interface AboutAnimatedContentProps {
  academyName: string;
}

export function AboutAnimatedContent({
  academyName,
}: AboutAnimatedContentProps) {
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
    { key: "about-line-1", content: "A Home For Every" },
    {
      key: "about-line-2",
      content: (
        <span className="italic font-medium text-brown">Musician</span>
      ),
    },
  ];

  const paragraphs = [
    `At ${academyName}, we believe music is not just something you learn, it is something you live. Our academy was built for beginners who are scared to start, for children discovering their first note, and for adults who finally want to play the instrument they always dreamed about.`,
    "Every student is guided by experienced mentors who focus on technique, confidence and joy. We blend structured learning with creative freedom, so you do not only play songs, you understand music.",
    "Whether you learn in our studio or online, you are part of a community that celebrates every small win.",
  ];

  return (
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
          <Eyebrow>WHO WE ARE</Eyebrow>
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
                src="/images/about/about-main.webp"
                alt="Experienced music mentor guiding a student at an acoustic studio piano"
                fill
                sizes="(min-width: 1024px) 34vw, 76vw"
                className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </motion.div>
          </motion.div>

          {/* Frame 2: Overlapping Landscape Detail — Guitar Technique & Notation */}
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
                src="/images/about/about-detail.webp"
                alt="Instructor demonstrating guitar chord placement alongside handwritten notation"
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 26vw, 58vw"
                className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </motion.div>
          </motion.div>

          {/* Frame 3: Offset Lower Accent — Flexible Studio & Online Learning Desk */}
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
                src="/images/about/about-online.webp"
                alt="Sunlit music desk prepared with keyboard, sheet notebook, and tablet for studio or online study"
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 18vw, 44vw"
                className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
