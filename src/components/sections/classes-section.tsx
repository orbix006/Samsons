import { SectionHeading } from "@/components/ui";
import { ClassCard } from "@/components/sections/class-card";
import { MOCK_CLASS_ITEMS } from "@/lib/mock/academy-showcase";
import { getActiveMusicClasses } from "@/lib/supabase/queries";

export async function ClassesSection() {
  const liveClasses = await getActiveMusicClasses();
  const isShowingMockup = liveClasses.length === 0;
  const classes = isShowingMockup ? MOCK_CLASS_ITEMS : liveClasses;

  return (
    <section
      id="classes"
      aria-labelledby="classes-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-beige py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            as="h2"
            eyebrow="OUR CLASSES"
            title={
              <span id="classes-heading">
                Find Your{" "}
                <span className="italic font-medium text-brown">Instrument</span>
              </span>
            }
            description="Explore structured private and ensemble instruction tailored to your musical goals."
          />

          {isShowingMockup ? (
            <p className="inline-flex w-fit items-center rounded-full border border-tan/55 bg-cream/90 px-3.5 py-1 text-xs font-medium text-brown shadow-xs">
              Sample Curriculum Preview
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((item, index) => (
            <ClassCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
