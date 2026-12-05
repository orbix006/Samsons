import { cacheLife, cacheTag } from "next/cache";
import { siteConfig, type StoryMilestone } from "@/lib/config/site";
import type { TestimonialItem } from "@/lib/config/testimonials";
import { createPublicClient } from "@/lib/supabase/public";
import type { Json } from "../../../supabase/types/database.types";

export interface ActiveMusicClassRecord {
  id: string;
  name: string;
  shortDescription?: string;
  description: string;
  images: string[];
  category?: string;
  instructorName?: string;
  instrumentName?: string;
  instrumentDescription?: string;
  instrumentImage?: string;
  instrumentInfo?: string;
  duration?: string;
  schedule?: string;
  pricing?: string;
  enrollmentStatus?: "open" | "waitlist" | "full" | "closed";
}

export interface PublicSiteSettingsRecord {
  academyName: string;
  shortName: string;
  siteDescription: string;
  phone: string;
  email: string;
  address: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  instagramUrl: string;
  mapsUrl: string;
  enquiryPopupEnabled: boolean;
}

export interface PublicStoryContentRecord {
  storyIntro: string | null;
  milestones: StoryMilestone[] | null;
}

function isSupabaseEnvConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

/**
 * Fetches active music classes from Supabase without reading user cookies,
 * cached under the `"classes"` tag for reuse across `ClassesSection` and
 * `ContactSection`.
 */
export async function getActiveMusicClasses(): Promise<
  ActiveMusicClassRecord[]
> {
  "use cache";
  cacheTag("classes");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return [];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("music_classes")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data.map((row) => {
      const rawStatus = row.enrollment_status;
      const enrollmentStatus =
        rawStatus === "open" ||
        rawStatus === "waitlist" ||
        rawStatus === "full" ||
        rawStatus === "closed"
          ? rawStatus
          : undefined;

      return {
        id: row.id,
        name: row.name,
        shortDescription: row.short_description?.trim() || undefined,
        description: row.description ?? "",
        images: Array.isArray(row.images) ? row.images : [],
        category: row.category?.trim() || undefined,
        instructorName: row.instructor_name?.trim() || undefined,
        instrumentName: row.instrument_name?.trim() || undefined,
        instrumentDescription: row.instrument_description?.trim() || undefined,
        instrumentImage: row.instrument_image?.trim() || undefined,
        instrumentInfo: row.instrument_info?.trim() || undefined,
        duration: row.duration?.trim() || undefined,
        schedule: row.schedule?.trim() || undefined,
        pricing: row.pricing?.trim() || undefined,
        enrollmentStatus,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Fetches published testimonials from Supabase without reading cookies,
 * cached under `"testimonials"`. Returns `[]` cleanly if the table has no rows
 * or has not yet been created.
 */
export async function getActiveTestimonials(): Promise<TestimonialItem[]> {
  "use cache";
  cacheTag("testimonials");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return [];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      id: row.id,
      quote: row.quote,
      authorLabel: row.author_label,
      instrument: row.instrument,
      relationship: row.relationship?.trim() || undefined,
      avatarUrl: row.avatar_url?.trim() || undefined,
    }));
  } catch {
    return [];
  }
}

/**
 * Fetches public site & contact settings layered safely over env defaults.
 */
export async function getPublicSiteSettings(): Promise<PublicSiteSettingsRecord> {
  "use cache";
  cacheTag("site-settings");
  cacheLife("hours");

  const fallback: PublicSiteSettingsRecord = {
    academyName: siteConfig.name,
    shortName: siteConfig.shortName,
    siteDescription: siteConfig.description,
    phone: siteConfig.contact.phone,
    email: siteConfig.contact.email,
    address: siteConfig.contact.address,
    whatsappNumber: siteConfig.contact.whatsappNumber,
    whatsappGreeting: siteConfig.contact.whatsappGreeting,
    instagramUrl: siteConfig.contact.instagramUrl,
    mapsUrl: siteConfig.contact.mapsUrl,
    enquiryPopupEnabled: true,
  };

  if (!isSupabaseEnvConfigured()) {
    return fallback;
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }

    return {
      academyName: data.academy_name?.trim() || fallback.academyName,
      shortName: data.short_name?.trim() || fallback.shortName,
      siteDescription:
        data.site_description?.trim() || fallback.siteDescription,
      phone: data.phone?.trim() ?? fallback.phone,
      email: data.email?.trim() ?? fallback.email,
      address: data.address?.trim() ?? fallback.address,
      whatsappNumber: data.whatsapp_number?.trim() ?? fallback.whatsappNumber,
      whatsappGreeting:
        data.whatsapp_greeting?.trim() || fallback.whatsappGreeting,
      instagramUrl: data.instagram_url?.trim() ?? fallback.instagramUrl,
      mapsUrl: data.maps_url?.trim() ?? fallback.mapsUrl,
      enquiryPopupEnabled:
        typeof data.enquiry_popup_enabled === "boolean"
          ? data.enquiry_popup_enabled
          : true,
    };
  } catch {
    return fallback;
  }
}

function extractStoryMilestones(raw: Json | undefined): PublicStoryContentRecord {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { storyIntro: null, milestones: null };
  }

  const record = raw as Record<string, unknown>;
  const storyIntro =
    typeof record.storyIntro === "string" && record.storyIntro.trim()
      ? record.storyIntro.trim()
      : null;

  if (!Array.isArray(record.milestones)) {
    return { storyIntro, milestones: null };
  }

  const milestones: StoryMilestone[] = [];
  for (const entry of record.milestones) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.id === "string" &&
      typeof item.year === "string" &&
      typeof item.phase === "string" &&
      typeof item.title === "string" &&
      typeof item.description === "string"
    ) {
      milestones.push({
        id: item.id,
        year: item.year,
        phase: item.phase,
        title: item.title,
        description: item.description,
        image:
          typeof item.imageSrc === "string" && item.imageSrc.trim()
            ? {
                src: item.imageSrc.trim(),
                alt:
                  typeof item.imageAlt === "string" && item.imageAlt.trim()
                    ? item.imageAlt.trim()
                    : item.title,
              }
            : undefined,
      });
    }
  }

  return {
    storyIntro,
    milestones: milestones.length > 0 ? milestones : null,
  };
}

/**
 * Fetches published editorial overrides (`site_content`) for homepage sections.
 */
export async function getPublicStoryContent(): Promise<PublicStoryContentRecord> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return { storyIntro: null, milestones: null };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("section_key", "editorial_home")
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) {
      return { storyIntro: null, milestones: null };
    }

    return extractStoryMilestones(data.content);
  } catch {
    return { storyIntro: null, milestones: null };
  }
}
