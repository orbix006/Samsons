import { AboutAnimatedContent } from "@/components/sections/about-animated-content";
import { StoryTimeline } from "@/components/sections/story-timeline";
import { siteConfig } from "@/lib/config/site";

export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-24 overflow-hidden border-t border-sand/60 academy-surface-cream py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-20 sm:space-y-24">
        {/* Main About Us Content & Collage */}
        <AboutAnimatedContent academyName={siteConfig.name} />

        {/* Our Story Subsection */}
        <div
          id="our-story"
          aria-labelledby="our-story-heading"
          className="scroll-mt-24 border-t border-sand pt-16 sm:pt-20"
        >
          <div className="mx-auto max-w-3xl text-center">
            <div
              aria-hidden="true"
              className="mx-auto mb-5 flex items-center justify-center gap-3"
            >
              <span className="h-px w-10 bg-tan/70" />
              <span className="h-1.5 w-1.5 rotate-45 border border-tan bg-beige" />
              <span className="h-px w-10 bg-tan/70" />
            </div>

            <h3
              id="our-story-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-deep-navy sm:text-4xl"
            >
              Our Story
            </h3>

            <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
              {siteConfig.name} began with a simple idea: quality music
              education should feel welcoming, not intimidating. Explore the
              chapters shaping how our students learn, listen, and grow together.
            </p>
          </div>

          {/* Chronological Story Timeline (Editable placeholder milestones in siteConfig) */}
          <div className="mt-12 sm:mt-16">
            <StoryTimeline milestones={siteConfig.storyTimeline} />
          </div>
        </div>
      </div>
    </section>
  );
}
