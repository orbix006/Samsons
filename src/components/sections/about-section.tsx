import { AboutAnimatedContent } from "@/components/sections/about-animated-content";
import { StoryTimeline } from "@/components/sections/story-timeline";
import { Eyebrow } from "@/components/ui";
import {
  toPublicStoryMilestones,
  type CmsAboutContent,
  type CmsStoryContent,
} from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";
import { getPublicCmsBundle } from "@/lib/supabase/queries";

export interface AboutSectionProps {
  aboutContent?: CmsAboutContent;
  storyContent?: CmsStoryContent;
  academyName?: string;
}

export async function AboutSection({
  aboutContent,
  storyContent,
  academyName,
}: AboutSectionProps = {}) {
  const cms =
    aboutContent && storyContent ? null : await getPublicCmsBundle();
  const resolvedAbout = aboutContent ?? cms!.about;
  const resolvedStory = storyContent ?? cms!.story;
  const milestones = toPublicStoryMilestones(resolvedStory.milestones);
  const resolvedAcademyName = academyName?.trim() || siteConfig.name;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-24 overflow-hidden border-t border-sand/60 academy-surface-cream py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-20 sm:space-y-24">
        {/* Main About Us Content & Collage */}
        <AboutAnimatedContent
          academyName={resolvedAcademyName}
          content={resolvedAbout}
        />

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

            <Eyebrow className="justify-center">
              {resolvedStory.eyebrow || "THE JOURNEY BEHIND THE MUSIC"}
            </Eyebrow>

            <h3
              id="our-story-heading"
              className="mt-3 font-serif text-3xl font-semibold tracking-tight text-deep-navy sm:text-4xl"
            >
              {resolvedStory.heading}
            </h3>

            <div className="mt-5 space-y-3 text-base leading-relaxed text-muted sm:text-lg">
              {resolvedStory.intro
                .split(/\n\n+/)
                .map((part) => part.trim())
                .filter(Boolean)
                .map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
            </div>
          </div>

          <div className="mt-12 sm:mt-16">
            <StoryTimeline milestones={milestones} />
          </div>
        </div>
      </div>
    </section>
  );
}
