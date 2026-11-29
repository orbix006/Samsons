import { SectionHeading } from "@/components/ui";
import {
  WhyChooseUsGrid,
  type WhyChooseUsItem,
} from "@/components/sections/why-choose-us-grid";

const WHY_CHOOSE_US_ITEMS: readonly WhyChooseUsItem[] = [
  {
    number: "01",
    title: "Expert Mentors",
    description:
      "Learn from trained and performing musicians who know how to teach, not just how to play.",
  },
  {
    number: "02",
    title: "Personal Attention",
    description:
      "Small batches and tailored lesson plans so every student progresses at their own pace.",
  },
  {
    number: "03",
    title: "Online and Offline Flexibility",
    description:
      "Attend in our studio or learn from home. Same quality, same mentors, your choice.",
  },
  {
    number: "04",
    title: "Performance Opportunities",
    description:
      "Regular recitals and events build real stage confidence for every age group.",
  },
] as const;

export function WhyChooseUsSection() {
  return (
    <section
      id="why-choose-us"
      aria-labelledby="why-choose-us-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-beige py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-14">
        <SectionHeading
          as="h2"
          eyebrow="WHY CHOOSE US"
          title={
            <span id="why-choose-us-heading">
              The Standard Your Music{" "}
              <span className="italic font-medium text-brown">Deserves</span>
            </span>
          }
        />

        <WhyChooseUsGrid items={WHY_CHOOSE_US_ITEMS} />
      </div>
    </section>
  );
}
