import { SectionHeading } from "@/components/ui";
import {
  MissionVisionPanels,
  type PurposePanelItem,
} from "@/components/sections/mission-vision-panels";

const PURPOSE_PANELS: readonly PurposePanelItem[] = [
  {
    number: "01",
    label: "01 / MISSION",
    title: "Our Mission",
    description:
      "To make quality music education accessible, inspiring and enjoyable for every learner, by combining expert teaching, modern facilities and a warm community.",
    theme: "cream",
  },
  {
    number: "02",
    label: "02 / VISION",
    title: "Our Vision",
    description:
      "To become a trusted name in music education, nurturing confident musicians and lifelong lovers of music across every generation.",
    theme: "navy",
  },
] as const;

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
          eyebrow="OUR PURPOSE"
          title={<span id="mission-vision-heading">Our Mission and Vision</span>}
        />

        <MissionVisionPanels panels={PURPOSE_PANELS} />
      </div>
    </section>
  );
}
