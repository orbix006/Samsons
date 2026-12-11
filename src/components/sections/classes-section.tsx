import { ArrowRight, Music2 } from "lucide-react";
import Link from "next/link";
import { SectionHeading } from "@/components/ui";
import { SectionStatePanel } from "@/components/ui/section-state-panel";
import { ClassCard } from "@/components/sections/class-card";
import type { CmsClassesStudioContent } from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";
import { DEFAULT_CLASS_OFFERINGS } from "@/lib/mock/academy-showcase";
import {
  getActiveMusicClassesResult,
  getPublicCmsBundle,
} from "@/lib/supabase/queries";

export interface ClassesSectionProps {
  cms?: CmsClassesStudioContent;
}

export async function ClassesSection({ cms }: ClassesSectionProps = {}) {
  const [classesResult, bundle] = await Promise.all([
    getActiveMusicClassesResult(),
    cms ? Promise.resolve(null) : getPublicCmsBundle(),
  ]);

  const resolvedCms = cms ?? bundle!.classesStudio;
  const shouldUseFallbackOfferings =
    classesResult.items.length === 0 &&
    (classesResult.unconfigured || classesResult.schemaMissing);
  const displayedClasses =
    classesResult.items.length > 0
      ? classesResult.items
      : shouldUseFallbackOfferings
        ? DEFAULT_CLASS_OFFERINGS
        : [];

  return (
    <section
      id="classes"
      aria-labelledby="classes-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-beige py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            as="h2"
            eyebrow={resolvedCms.classesEyebrow}
            title={
              <span id="classes-heading">
                {resolvedCms.classesHeading}{" "}
                <span className="italic font-medium text-brown">
                  {resolvedCms.classesHeadingAccent}
                </span>
              </span>
            }
            description={resolvedCms.classesDescription}
          />

          <Link
            href={siteConfig.routes.classesShowcase}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-navy bg-navy px-5 py-2.5 text-xs font-semibold tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <span>Explore All Classes</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>

        {classesResult.hasError ? (
          <SectionStatePanel
            variant="error"
            title="Unable to load classes"
            description="Unable to connect. Please check your internet connection and try again."
          />
        ) : displayedClasses.length === 0 ? (
          <SectionStatePanel
            variant="empty"
            icon={Music2}
            title="No classes are currently available."
            description="Our class schedule is being updated. Reach out below for studio or online coaching enquiries."
          />
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {displayedClasses.map((item, index) => (
              <ClassCard key={item.id} item={item} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
