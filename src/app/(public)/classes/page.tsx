import type { Metadata } from "next";
import { GalleryShowcase } from "@/components/sections/gallery-showcase";
import {
  getPublicGalleryItemsResult,
  getPublicSiteSettings,
} from "@/lib/supabase/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  return {
    title: `Classes & Performances | ${settings.academyName}`,
    description: `Watch student recitals, faculty showcases, and studio performances from ${settings.academyName}.`,
    alternates: {
      canonical: "/classes",
    },
  };
}

export default async function PublicClassesPage() {
  const result = await getPublicGalleryItemsResult();

  return (
    <main className="flex-1 bg-cream pt-16 sm:pt-20">
      <GalleryShowcase
        items={result.items}
        hasError={result.hasError}
        mode="page"
      />
    </main>
  );
}
