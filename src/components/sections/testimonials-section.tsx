import { SectionHeading } from "@/components/ui";
import { TestimonialsCarousel } from "@/components/sections/testimonials-carousel";
import { PLACEHOLDER_TESTIMONIALS } from "@/lib/config/testimonials";
import { getActiveTestimonials } from "@/lib/supabase/queries";

export async function TestimonialsSection() {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );

  const liveTestimonials = await getActiveTestimonials();

  // When connected to Supabase, only render published database testimonials so
  // unpublished or deleted testimonials immediately disappear from the website.
  const items = isSupabaseConfigured
    ? liveTestimonials
    : PLACEHOLDER_TESTIMONIALS;

  if (items.length === 0) {
    return null;
  }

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

        <TestimonialsCarousel items={items} />
      </div>
    </section>
  );
}
