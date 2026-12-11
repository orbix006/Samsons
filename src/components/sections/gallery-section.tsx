import { GalleryShowcase } from "@/components/sections/gallery-showcase";
import { getPublicGalleryItemsResult } from "@/lib/supabase/queries";

export async function GallerySection() {
  const result = await getPublicGalleryItemsResult();
  return (
    <GalleryShowcase
      items={result.items}
      hasError={result.hasError}
      mode="homepage"
    />
  );
}
