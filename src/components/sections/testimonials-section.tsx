import { Quote } from "lucide-react";
import { SectionHeading } from "@/components/ui";
import { SectionStatePanel } from "@/components/ui/section-state-panel";
import { TestimonialsCarousel } from "@/components/sections/testimonials-carousel";
import { getActiveTestimonialsResult } from "@/lib/supabase/queries";

const TESTIMONIALS_DESCRIPTION =
  "Behind every instrument is a person with a dream, a challenge and a journey.\n\nWe believe the most meaningful measure of music education is the growth students experience along the way.";

export async function TestimonialsSection() {
  const result = await getActiveTestimonialsResult();

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="scroll-mt-24 overflow-hidden border-t border-sand/60 academy-surface-beige py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-14">
        <SectionHeading
          as="h2"
          align="center"
          eyebrow="STORIES THAT INSPIRE"
          title={
            <span id="testimonials-heading">
              Every Student Has a Story{" "}
              <span className="italic font-medium text-brown">
                Worth Hearing.
              </span>
            </span>
          }
          description={TESTIMONIALS_DESCRIPTION}
        />

        {result.hasError ? (
          <SectionStatePanel
            variant="error"
            className="mx-auto max-w-xl"
            title="Unable to load student stories"
            description="Unable to connect. Please check your internet connection and try again."
          />
        ) : result.items.length > 0 ? (
          <TestimonialsCarousel items={result.items} />
        ) : (
          <SectionStatePanel
            variant="empty"
            icon={Quote}
            className="mx-auto max-w-xl"
            title="Student stories will appear here soon."
            description="Genuine reflections from our students and parents will be shared here once published."
          />
        )}
      </div>
    </section>
  );
}
