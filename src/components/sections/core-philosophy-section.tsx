import { BackgroundImageSlider, SectionHeading, type BackgroundSlide } from "@/components/ui";
import {
  PhilosophyPillar,
  type PhilosophyPillarItem,
} from "@/components/sections/philosophy-pillar";
import { cn } from "@/lib/utils/cn";

const PHILOSOPHY_BACKGROUND_SLIDES: readonly BackgroundSlide[] = [
  {
    src: "/images/studio/studio-recital-hall.webp",
    alt: "Daylight conservatory recital hall",
  },
  {
    src: "/images/classes/class-piano.webp",
    alt: "Hands performing on grand piano keys",
  },
  {
    src: "/images/classes/class-violin.webp",
    alt: "Acoustic violin resting beside music score",
  },
  {
    src: "/images/studio/studio-practice-lounge.webp",
    alt: "Quiet conservatory practice lounge",
  },
] as const;

const PHILOSOPHY_PILLARS: readonly PhilosophyPillarItem[] = [
  {
    number: "01",
    title: "PASSION",
    quote: "Learning with genuine love and enthusiasm for music.",
  },
  {
    number: "02",
    title: "DISCIPLINE",
    quote: "Growing through consistency, patience and practice.",
  },
  {
    number: "03",
    title: "CREATIVITY",
    quote: "Finding your own musical identity and expressing yourself.",
  },
  {
    number: "04",
    title: "COMMUNITY",
    quote: "Growing, learning and creating music together.",
  },
] as const;

export function CorePhilosophySection() {
  return (
    <section
      id="core-philosophy"
      aria-labelledby="core-philosophy-heading"
      className="relative scroll-mt-24 overflow-hidden border-t border-sand/60 academy-surface-cream-halo py-24 sm:py-32 lg:py-36"
    >
      <BackgroundImageSlider
        slides={PHILOSOPHY_BACKGROUND_SLIDES}
        tone="light"
        intervalMs={7200}
        imageOpacityClassName="opacity-25"
        overlayClassName="bg-gradient-to-b from-cream/92 via-cream/78 to-cream/92"
      />

      <div className="container-academy relative z-10">
        {/* Centered Heading & Main Statement */}
        <div className="mx-auto max-w-3xl text-center">
          <SectionHeading
            as="h2"
            align="center"
            eyebrow="OUR CORE VALUES"
            title={
              <span id="core-philosophy-heading">
                Guided by Purpose &amp;{" "}
                <span className="italic font-medium text-brown">Heart</span>
              </span>
            }
          />

          <div
            aria-hidden="true"
            className="mx-auto my-8 h-px w-16 bg-tan/65 sm:my-10"
          />

          <blockquote className="mx-auto max-w-2xl">
            <p className="font-serif text-2xl font-normal italic leading-snug tracking-tight text-navy sm:text-3xl lg:text-[2.35rem]">
              &ldquo;We teach the person first and the instrument
              second.&rdquo;
            </p>
          </blockquote>
        </div>

        {/* Four Philosophy Pillars */}
        <div className="mt-16 border-t border-sand pt-14 sm:mt-20 sm:pt-16">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-sand">
            {PHILOSOPHY_PILLARS.map((pillar, index) => (
              <PhilosophyPillar
                key={pillar.number}
                pillar={pillar}
                index={index}
                className={cn(
                  index === 0
                    ? "lg:pr-8"
                    : index === PHILOSOPHY_PILLARS.length - 1
                      ? "lg:pl-8"
                      : "lg:px-8",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
