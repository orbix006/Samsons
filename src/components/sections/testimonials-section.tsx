import { SectionHeading } from "@/components/ui";
import { TestimonialsCarousel } from "@/components/sections/testimonials-carousel";
import { PLACEHOLDER_TESTIMONIALS } from "@/lib/config/testimonials";

export function TestimonialsSection() {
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
          eyebrow="STUDENT VOICES"
          title={
            <span id="testimonials-heading">Heard From Our Students</span>
          }
        />

        <TestimonialsCarousel items={PLACEHOLDER_TESTIMONIALS} />
      </div>
    </section>
  );
}
