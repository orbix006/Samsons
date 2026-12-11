import type { Metadata } from "next";
import { EventsShowcase } from "@/components/sections/events-showcase";
import { DEFAULT_CLASS_OFFERINGS } from "@/lib/mock/academy-showcase";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicCmsBundle,
  getPublicEventsResult,
  getPublicSiteSettings,
} from "@/lib/supabase/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  return {
    title: `Performance & Event Booking | ${settings.academyName}`,
    description: `Explore live acoustic concerts, private recitals, and event bookings with ${settings.academyName}.`,
    alternates: {
      canonical: "/events",
    },
  };
}

export default async function PublicEventsPage() {
  const [eventsResult, classes, bundle] = await Promise.all([
    getPublicEventsResult(),
    getActiveMusicClasses(),
    getPublicCmsBundle(),
  ]);
  const activeNames =
    classes.length > 0
      ? classes.map((c) => c.name)
      : DEFAULT_CLASS_OFFERINGS.map((c) => c.name);
  const instrumentOptions = buildAllowedInstruments(activeNames);

  return (
    <main className="flex-1 bg-cream pt-16 sm:pt-20">
      <EventsShowcase
        events={eventsResult.items}
        hasError={eventsResult.hasError}
        instrumentOptions={instrumentOptions}
        description={bundle.classesStudio.studioDescription}
        supportingNote={bundle.classesStudio.studioSupportingNote}
        supportingImages={bundle.classesStudio.studioSupportingImages}
        mode="page"
      />
    </main>
  );
}
