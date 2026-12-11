"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { AcademyLogo } from "@/components/auth/academy-logo";

export function AuthHeroPanel() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="Music Academy showcase"
      className="relative flex h-52 w-full flex-col justify-between overflow-hidden bg-deep-navy px-6 py-6 text-cream sm:h-64 lg:h-full lg:min-h-screen lg:px-14 lg:py-12"
    >
      {/* Background Conservatory Photograph */}
      <Image
        src="/images/hero/auth-conservatory.jpg"
        alt="Sunlit music academy recital room with a grand piano and cello"
        fill
        loading="eager"
        fetchPriority="high"
        quality={75}
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover object-center"
      />

      {/* Dark Navy Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-deep-navy/95 via-navy/75 to-deep-navy/65"
      />

      {/* Top Logo */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.45, ease: "easeOut" }
        }
        className="relative z-10"
      >
        <AcademyLogo tone="light" />
      </motion.div>

      {/* Bottom Heading & Quote */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.55, delay: 0.08, ease: "easeOut" }
        }
        className="relative z-10 max-w-lg"
      >
        <h2 className="font-serif text-2xl font-semibold leading-[1.1] tracking-tight text-cream sm:text-3xl lg:text-5xl">
          Where Discipline Meets Resonance.
        </h2>

        <blockquote className="mt-4 hidden border-l border-tan/60 pl-4 lg:block">
          <p className="font-serif text-lg italic leading-relaxed text-beige/95">
            &ldquo;To play a wrong note is insignificant; to play without
            passion is inexcusable.&rdquo;
          </p>
          <footer className="mt-1.5 text-xs uppercase tracking-[0.2em] text-sand/80">
            Ludwig van Beethoven
          </footer>
        </blockquote>
      </motion.div>
    </section>
  );
}
