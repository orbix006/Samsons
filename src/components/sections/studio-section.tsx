import { EventsShowcase } from "@/components/sections/events-showcase";
import type { CmsClassesStudioContent } from "@/lib/cms/defaults";
import { DEFAULT_CLASS_OFFERINGS } from "@/lib/mock/academy-showcase";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicCmsBundle,
  getPublicEventsResult,
} from "@/lib/supabase/queries";

export interface StudioSectionProps {
  cms?: CmsClassesStudioContent;
}

export async function StudioSection({ cms }: StudioSectionProps = {}) {
  const [eventsResult, classes, bundle] = await Promise.all([
    getPublicEventsResult(),
    getActiveMusicClasses(),
    cms ? Promise.resolve(null) : getPublicCmsBundle(),
  ]);

  const resolvedCms = cms ?? bundle!.classesStudio;
  const activeClassNames =
    classes.length > 0
      ? classes.map((c) => c.name)
      : DEFAULT_CLASS_OFFERINGS.map((c) => c.name);
  const instrumentOptions = buildAllowedInstruments(activeClassNames);

  return (
    <EventsShowcase
      events={eventsResult.items}
      hasError={eventsResult.hasError}
      instrumentOptions={instrumentOptions}
      description={resolvedCms.studioDescription}
      supportingNote={resolvedCms.studioSupportingNote}
      supportingImages={resolvedCms.studioSupportingImages}
      mode="homepage"
    />
  );
}
