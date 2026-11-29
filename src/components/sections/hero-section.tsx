"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Music } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { useLoaderState } from "@/components/layout/loader-context";
import { Button, Eyebrow } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

interface HeroSlide {
  src: string;
  alt: string;
  imageClassName: string;
  motionClassName: "hero-ken-burns-a" | "hero-ken-burns-b";
  scrimTintClassName: string;
}

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    src: "/images/music-hero-background.webp",
    alt: "Deep navy conservatory backdrop adorned with drifting antique gold musical notes",
    imageClassName:
      "object-cover object-[84%_center] sm:object-[78%_center] lg:object-center",
    motionClassName: "hero-ken-burns-a",
    scrimTintClassName: "bg-deep-navy/10",
  },
  {
    src: "/images/studio/studio-recital-hall.webp",
    alt: "Daylight timber recital hall with grand piano and warm walnut panelling",
    imageClassName: "object-cover object-center",
    motionClassName: "hero-ken-burns-b",
    scrimTintClassName: "bg-deep-navy/68",
  },
  {
    src: "/images/classes/class-piano.webp",
    alt: "Musician practicing at a warm acoustic grand piano beside sunlit conservatory windows",
    imageClassName: "object-cover object-center",
    motionClassName: "hero-ken-burns-a",
    scrimTintClassName: "bg-deep-navy/70",
  },
  {
    src: "/images/studio/studio-recording-suite.webp",
    alt: "Boutique acoustic recording and mixing suite in midnight navy and brushed walnut",
    imageClassName: "object-cover object-center",
    motionClassName: "hero-ken-burns-b",
    scrimTintClassName: "bg-deep-navy/68",
  },
] as const;

const HERO_SLIDE_INTERVAL_MS = 8500;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isHeroInView = useInView(sectionRef, { amount: 0.1 });
  const { isHeroReady } = useLoaderState();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canReveal = Boolean(prefersReducedMotion || isHeroReady);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || !isHeroInView || HERO_SLIDES.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isHeroInView]);

  const currentSlideIndex = prefersReducedMotion ? 0 : activeSlideIndex;

  const handleScrollAction = (sectionId: string, label: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    toast(`${label} coming soon`, {
      description:
        "This section will be added in the upcoming build phase.",
    });
  };

  const headingLines = [
    { key: "line-1", content: "Where Music" },
    { key: "line-2", content: "Becomes" },
    {
      key: "line-3",
      content: (
        <span className="italic font-medium text-tan">Your Language</span>
      ),
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-screen min-h-[100dvh] w-full scroll-mt-24 flex-col justify-center overflow-hidden bg-cream pt-24 pb-16 text-deep-navy transition-colors duration-300 sm:pt-28 sm:pb-20"
    >
      {/* Live-Motion Cinematic Ken Burns Background Slider (begins immediately on load) */}
      <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === currentSlideIndex;
          const isPrimary = index === 0;

          return (
            <div
              key={slide.src}
              className={cn(
                "absolute inset-0 transition-opacity duration-[2200ms] ease-in-out motion-reduce:transition-none",
                isActive ? "opacity-100" : "opacity-0",
              )}
            >
              <div
                className={cn(
                  "absolute -inset-[2%] will-change-transform",
                  !prefersReducedMotion ? slide.motionClassName : null,
                )}
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority={isPrimary}
                  loading={isPrimary ? undefined : "lazy"}
                  quality={isPrimary ? 85 : 75}
                  sizes="100vw"
                  className={slide.imageClassName}
                />
              </div>

              {/* Calibrated navy tint per slide inside Dark Mode */}
              <div
                className={cn(
                  "theme-dark-only absolute inset-0 transition-opacity duration-[2200ms] ease-in-out",
                  slide.scrimTintClassName,
                )}
              />
            </div>
          );
        })}

        {/* Dark-Mode Scrim: maintains luminous antique-gold notes on deep midnight navy */}
        <div className="theme-dark-only pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#0C1629]/70 via-[#0C1629]/30 to-transparent" />
        <div className="theme-dark-only pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0C1629]/50 via-transparent to-[#0C1629]/28" />

        {/* Light-Mode Veil: transforms hero into a warm, sunlit ivory canvas */}
        <div className="theme-light-only pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#FAF6EE]/95 via-[#FAF6EE]/86 to-[#FAF6EE]/70" />
        <div className="theme-light-only pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#FAF6EE]/85 via-transparent to-[#FAF6EE]/75" />
      </div>

      {/* Balanced Two-Column Editorial Hero Layout */}
      <div className="container-academy relative z-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Core Hero Copy & CTAs */}
          <div className="max-w-[600px] lg:col-span-6">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={canReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <Eyebrow>MUSIC ACADEMY</Eyebrow>
            </motion.div>

            {/* Editorial Line-by-Line Mask Reveal (<= 3 lines) */}
            <h1
              id="hero-heading"
              className="mt-5 font-serif text-4xl font-semibold leading-[1.04] tracking-tight text-deep-navy sm:text-5xl md:text-6xl lg:text-[4.25rem]"
            >
              {headingLines.map((line, index) => (
                <span key={line.key} className="block overflow-hidden pb-1">
                  <motion.span
                    className="block"
                    initial={
                      prefersReducedMotion ? false : { y: "105%", opacity: 0 }
                    }
                    animate={
                      canReveal
                        ? { y: "0%", opacity: 1 }
                        : { y: "105%", opacity: 0 }
                    }
                    transition={{
                      duration: 0.62,
                      delay: canReveal ? 0.08 + index * 0.1 : 0,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {line.content}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={canReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{
                duration: 0.55,
                delay: canReveal ? 0.32 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-6 max-w-xl text-base leading-relaxed text-deep-navy/85 sm:text-lg"
            >
              Learn piano, guitar, vocals, drums and more from passionate
              mentors, in our studio or online.
            </motion.p>

            {/* Primary & Secondary Buttons */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={canReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{
                duration: 0.55,
                delay: canReveal ? 0.42 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center"
            >
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => handleScrollAction("classes", "Explore Classes")}
                className="w-full sm:w-auto"
              >
                Explore Classes
              </Button>

              <Button
                variant="outline"
                size="lg"
                leftIcon={<Music className="h-4 w-4" />}
                onClick={() =>
                  handleScrollAction("contact", "Book a Free Demo")
                }
                className="w-full sm:w-auto"
              >
                Book a Free Demo
              </Button>
            </motion.div>
          </div>

          {/* Right Column: Arched Conservatory Centerpiece */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={canReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{
              duration: 0.75,
              delay: canReveal ? 0.22 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex justify-center lg:col-span-6 lg:justify-end"
          >
            <a
              href="#studio"
              onClick={(event) => {
                event.preventDefault();
                handleScrollAction("studio", "Studio Showcase");
              }}
              aria-label="Explore the acoustic recital room and studio spaces"
              className={cn(
                "group relative block w-full max-w-[360px] rounded-t-[999px] rounded-b-[16px] border border-tan/45 bg-surface-elevated/45 p-2 shadow-[0_24px_56px_-16px_rgba(12,22,41,0.34)] backdrop-blur-[2px] transition-all duration-500 ease-out hover:border-tan/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy sm:max-w-[420px] lg:max-w-[390px] xl:max-w-[420px]",
                !prefersReducedMotion ? "hero-float-slow" : null,
              )}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[999px] rounded-b-[12px] bg-[#0C1629] lg:aspect-[4/5]">
                <Image
                  src="/images/hero/auth-conservatory.jpg"
                  alt="Sunlit conservatory recital room with grand piano and acoustic cello"
                  fill
                  priority
                  quality={85}
                  sizes="(min-width: 1280px) 420px, (min-width: 1024px) 390px, (min-width: 640px) 420px, 92vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />

                {/* Fixed midnight lower gradient preserving caption legibility over photo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C1629]/85 via-[#0C1629]/15 to-transparent"
                />

                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
                  <div>
                    <p className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#E2D5BC]">
                      <span
                        aria-hidden="true"
                        className="inline-block h-px w-5 bg-tan"
                      />
                      <span>THE CONSERVATORY</span>
                    </p>
                    <p className="mt-1 font-serif text-lg font-medium italic leading-snug text-[#FAF6EE] sm:text-xl">
                      Studio &amp; Recital Craft
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-tan/55 bg-[#0C1629]/75 text-[#FAF6EE] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:border-tan"
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-tan" />
                  </span>
                </div>
              </div>
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
