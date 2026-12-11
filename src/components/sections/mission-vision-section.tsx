import { SectionHeading } from "@/components/ui";
import {
  MissionVisionPanels,
  type PurposePanelItem,
} from "@/components/sections/mission-vision-panels";

const PURPOSE_PANELS: readonly PurposePanelItem[] = [
  {
    number: "01",
    label: "01 / VISION",
    title: "Our Vision",
    description:
      "To inspire a generation of individuals who embrace music as a lifelong journey of learning, creativity and expression.",
    theme: "navy",
  },
  {
    number: "02",
    label: "02 / MISSION",
    title: "Our Mission",
    description:
      "To make quality music education accessible, engaging and meaningful through structured learning, personal guidance and opportunities for creative growth.",
    theme: "cream",
  },
] as const;

const PURPOSE_DESCRIPTION =
  "We believe music is more than a skill. It is a language of emotions, creativity and connection.\n\nOur purpose is to create an environment where anyone with an interest in music feels encouraged to begin, explore and grow.\n\nWe want every student to experience the confidence of learning something new, the satisfaction of overcoming challenges and the joy of creating something of their own.";

export function MissionVisionSection() {
  return (
    <section
      id="mission-vision"
      aria-labelledby="mission-vision-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-cream py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-14">
        <SectionHeading
          as="h2"
          eyebrow="WHY WE EXIST"
          title={
            <span id="mission-vision-heading">
              We Don&apos;t Just Teach Music.{" "}
              <span className="italic font-medium text-brown">
                We Inspire Expression.
              </span>
            </span>
          }
          description={PURPOSE_DESCRIPTION}
        />

        <MissionVisionPanels panels={PURPOSE_PANELS} />
      </div>
    </section>
  );
}
