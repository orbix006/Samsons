import { cacheLife, cacheTag } from "next/cache";
import { SectionHeading } from "@/components/ui";
import { StudioRow, type StudioRowItem } from "@/components/sections/studio-row";
import {
  MOCK_STUDIO_HIGHLIGHTS,
  MOCK_STUDIO_SPACES,
} from "@/lib/mock/academy-showcase";
import { createPublicClient } from "@/lib/supabase/public";
import { sanitizeHttpUrl } from "@/lib/utils/format";

/**
 * Fetches active studio items from `studio_items` without reading cookies,
 * cached under the `"studio"` tag for on-demand revalidation.
 */
async function getActiveStudioItems(): Promise<StudioRowItem[]> {
  "use cache";
  cacheTag("studio");
  cacheLife("hours");

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return [];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("studio_items")
      .select(
        "id, header, subheading, description, link, thumbnail_url, is_active, display_order",
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      header: row.header,
      subheading: row.subheading,
      description: row.description,
      safeLink: sanitizeHttpUrl(row.link),
      thumbnailUrl: row.thumbnail_url?.trim() || null,
    }));
  } catch {
    return [];
  }
}

export async function StudioSection() {
  const liveStudioItems = await getActiveStudioItems();
  const isShowingMockup = liveStudioItems.length === 0;
  const studioItems = isShowingMockup ? MOCK_STUDIO_SPACES : liveStudioItems;

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-cream py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-14 sm:space-y-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            as="h2"
            eyebrow="OUR STUDIO"
            title={
              <span id="studio-heading">
                Spaces Built for{" "}
                <span className="italic font-medium text-brown">
                  Sound &amp; Stage
                </span>
              </span>
            }
            description="Discover our acoustic practice rooms, recording suites, recitals, and studio highlights."
          />

          {isShowingMockup ? (
            <p className="inline-flex w-fit items-center rounded-full border border-tan/55 bg-beige/85 px-3.5 py-1 text-xs font-medium text-brown shadow-xs">
              Sample Studio Preview
            </p>
          ) : null}
        </div>

        <div className="space-y-16 sm:space-y-20">
          {studioItems.map((item, index) => (
            <StudioRow key={item.id} item={item} index={index} />
          ))}
        </div>

        {isShowingMockup ? (
          <div className="grid grid-cols-1 gap-5 border-t border-sand pt-12 md:grid-cols-3">
            {MOCK_STUDIO_HIGHLIGHTS.map((highlight) => (
              <div
                key={highlight.id}
                className="rounded-[14px] border border-sand/90 bg-surface-elevated/85 p-6 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-tan/75 hover:shadow-elevated"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                  {highlight.label}
                </p>
                <h3 className="mt-2 font-serif text-xl font-semibold text-deep-navy">
                  {highlight.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {highlight.detail}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
