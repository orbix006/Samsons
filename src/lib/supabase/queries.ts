import { cacheLife, cacheTag } from "next/cache";
import {
  getDefaultCmsBundle,
  toPublicStoryMilestones,
  type CmsAboutContent,
  type CmsClassesStudioContent,
  type CmsFooterContent,
  type CmsHomepageContent,
  type CmsStoryContent,
  type PublicCmsBundle,
  type PublicEventItem,
  type PublicGalleryItem,
} from "@/lib/cms/defaults";
import {
  siteConfig,
  type AcademyBranchLocation,
  type StoryMilestone,
} from "@/lib/config/site";
import type { TestimonialItem } from "@/lib/config/testimonials";
import { createPublicClient } from "@/lib/supabase/public";
import { sanitizeHttpUrl } from "@/lib/utils/format";
import { logServerError } from "@/lib/utils/logger";
import type { Json } from "../../../supabase/types/database.types";

export interface PublicQueryResult<T> {
  items: T[];
  hasError: boolean;
  schemaMissing: boolean;
  unconfigured: boolean;
}

function isMissingPublicRelation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "42501" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    msg.includes("could not find the table") ||
    msg.includes("could not find the") ||
    (msg.includes("relation") && msg.includes("does not exist")) ||
    (msg.includes("column") && msg.includes("does not exist")) ||
    msg.includes("permission denied")
  );
}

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
  logoUrl: string;
  phone: string;
  altPhone: string;
  email: string;
  address: string;
  operatingHours: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  instagramUrl: string;
  mapsUrl: string;
  branches: AcademyBranchLocation[];
  enquiryPopupEnabled: boolean;
}

export interface PublicSocialLinkRecord {
  id: string;
  platform: string;
  label: string;
  handle: string | null;
  url: string;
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
export async function getActiveMusicClassesResult(): Promise<
  PublicQueryResult<ActiveMusicClassRecord>
> {
  "use cache";
  cacheTag("classes");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return { items: [], hasError: false, schemaMissing: false, unconfigured: true };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("music_classes")
      .select(
        "id, name, short_description, description, images, category, instructor_name, instrument_name, instrument_description, instrument_image, instrument_info, duration, schedule, pricing, enrollment_status",
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      if (isMissingPublicRelation(error)) {
        return {
          items: [],
          hasError: false,
          schemaMissing: true,
          unconfigured: false,
        };
      }
      logServerError("public.query.music_classes", error);
      return {
        items: [],
        hasError: true,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    if (!data) {
      return {
        items: [],
        hasError: false,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    const items: ActiveMusicClassRecord[] = data.map((row): ActiveMusicClassRecord => {
      const rawStatus = row.enrollment_status;
      const enrollmentStatus: ActiveMusicClassRecord["enrollmentStatus"] =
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

    return { items, hasError: false, schemaMissing: false, unconfigured: false };
  } catch (err) {
    logServerError("public.query.music_classes_exception", err);
    return { items: [], hasError: true, schemaMissing: false, unconfigured: false };
  }
}

export async function getActiveMusicClasses(): Promise<
  ActiveMusicClassRecord[]
> {
  const res = await getActiveMusicClassesResult();
  return res.items;
}

/**
 * Fetches published testimonials with error/empty differentiation.
 */
export async function getActiveTestimonialsResult(): Promise<
  PublicQueryResult<TestimonialItem>
> {
  "use cache";
  cacheTag("testimonials");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return { items: [], hasError: false, schemaMissing: false, unconfigured: true };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("testimonials")
      .select("id, quote, author_label, instrument, relationship, avatar_url")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingPublicRelation(error)) {
        return {
          items: [],
          hasError: false,
          schemaMissing: true,
          unconfigured: false,
        };
      }
      logServerError("public.query.testimonials", error);
      return {
        items: [],
        hasError: true,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    if (!data) {
      return {
        items: [],
        hasError: false,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    const items = data.map((row) => ({
      id: row.id,
      quote: row.quote,
      authorLabel: row.author_label,
      instrument: row.instrument,
      relationship: row.relationship?.trim() || undefined,
      avatarUrl: row.avatar_url?.trim() || undefined,
    }));

    return { items, hasError: false, schemaMissing: false, unconfigured: false };
  } catch (err) {
    logServerError("public.query.testimonials_exception", err);
    return { items: [], hasError: true, schemaMissing: false, unconfigured: false };
  }
}

export async function getActiveTestimonials(): Promise<TestimonialItem[]> {
  const res = await getActiveTestimonialsResult();
  return res.items;
}

function normalizeBranchesPayload(
  raw: Json | undefined,
  fallback: readonly AcademyBranchLocation[],
): AcademyBranchLocation[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return [...fallback];
  }
  const rec = raw as Record<string, unknown>;
  if (!Array.isArray(rec.branches) || rec.branches.length === 0) {
    return [...fallback];
  }

  const normalized: AcademyBranchLocation[] = [];
  for (const item of rec.branches) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const entry = item as Record<string, unknown>;
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    const location =
      typeof entry.location === "string" ? entry.location.trim() : "";
    const mapsUrl =
      typeof entry.mapsUrl === "string"
        ? (sanitizeHttpUrl(entry.mapsUrl) ?? "")
        : "";
    if (!id || !name || !location || !mapsUrl) continue;
    normalized.push({
      id,
      name,
      location,
      mapsUrl,
      isSearchFallback: Boolean(entry.isSearchFallback),
    });
  }

  return normalized.length > 0 ? normalized : [...fallback];
}

/**
 * Fetches public site & contact settings layered safely over official defaults.
 */
export async function getPublicSiteSettings(): Promise<PublicSiteSettingsRecord> {
  "use cache";
  cacheTag("site-settings");
  cacheLife("hours");

  const fallback: PublicSiteSettingsRecord = {
    academyName: siteConfig.name,
    shortName: siteConfig.shortName,
    siteDescription: siteConfig.description,
    logoUrl: "",
    phone: siteConfig.contact.phone,
    altPhone: siteConfig.contact.altPhone,
    email: siteConfig.contact.email,
    address: siteConfig.contact.address,
    operatingHours: "",
    whatsappNumber: siteConfig.contact.whatsappNumber,
    whatsappGreeting: siteConfig.contact.whatsappGreeting,
    instagramUrl: siteConfig.contact.instagramUrl,
    mapsUrl: siteConfig.contact.mapsUrl,
    branches: [...siteConfig.contact.branches],
    enquiryPopupEnabled: true,
  };

  if (!isSupabaseEnvConfigured()) {
    return fallback;
  }

  try {
    const supabase = createPublicClient();
    const [{ data, error }, { data: branchRow }] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", "default").maybeSingle(),
      supabase
        .from("site_content")
        .select("content")
        .eq("section_key", "branch_locations")
        .eq("is_published", true)
        .maybeSingle(),
    ]);

    const resolvedBranches = normalizeBranchesPayload(
      branchRow?.content,
      fallback.branches,
    );

    if (error || !data) {
      return {
        ...fallback,
        branches: resolvedBranches,
      };
    }

    return {
      academyName: data.academy_name?.trim() || fallback.academyName,
      shortName: data.short_name?.trim() || fallback.shortName,
      siteDescription:
        data.site_description?.trim() || fallback.siteDescription,
      logoUrl: data.logo_url?.trim() ?? "",
      phone: data.phone?.trim() || fallback.phone,
      altPhone: data.alt_phone?.trim() || fallback.altPhone,
      email: data.email?.trim() ?? "",
      address: data.address?.trim() || fallback.address,
      operatingHours: data.operating_hours?.trim() ?? "",
      whatsappNumber: data.whatsapp_number?.trim() || fallback.whatsappNumber,
      whatsappGreeting:
        data.whatsapp_greeting?.trim() || fallback.whatsappGreeting,
      instagramUrl: data.instagram_url?.trim() || fallback.instagramUrl,
      mapsUrl: data.maps_url?.trim() || fallback.mapsUrl,
      branches: resolvedBranches,
      enquiryPopupEnabled:
        typeof data.enquiry_popup_enabled === "boolean"
          ? data.enquiry_popup_enabled
          : true,
    };
  } catch {
    return fallback;
  }
}

/**
 * Fetches active social media channels from `social_links` ordered by
 * `display_order` for public Header, Footer, and Contact sections. Falls back
 * to the official `@samsonsmusicacademy` Instagram profile if no DB rows exist.
 */
export async function getPublicSocialLinks(): Promise<PublicSocialLinkRecord[]> {
  "use cache";
  cacheTag("social-links");
  cacheLife("hours");

  const defaultInstagram: PublicSocialLinkRecord = {
    id: "official-instagram",
    platform: "instagram",
    label: "Instagram",
    handle: siteConfig.contact.instagramHandle,
    url: siteConfig.contact.instagramUrl,
  };

  if (!isSupabaseEnvConfigured()) {
    return [defaultInstagram];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("social_links")
      .select("id, platform, label, handle, url, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [defaultInstagram];
    }

    const result: PublicSocialLinkRecord[] = [];
    for (const row of data) {
      const safeUrl = sanitizeHttpUrl(row.url);
      if (!safeUrl) continue;
      result.push({
        id: row.id,
        platform: row.platform,
        label: row.label,
        handle: row.handle?.trim() || null,
        url: safeUrl,
      });
    }
    return result.length > 0 ? result : [defaultInstagram];
  } catch {
    return [defaultInstagram];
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
      .select("section_key, content")
      .in("section_key", ["our_story", "editorial_home"])
      .eq("is_published", true);

    if (error || !data || data.length === 0) {
      return { storyIntro: null, milestones: null };
    }

    const storyRow = data.find((r) => r.section_key === "our_story");
    if (storyRow) {
      const rec = storyRow.content as Record<string, unknown> | null;
      if (rec && typeof rec === "object" && !Array.isArray(rec)) {
        const intro =
          typeof rec.intro === "string" && rec.intro.trim()
            ? rec.intro.trim()
            : null;
        const rawList = Array.isArray(rec.milestones) ? rec.milestones : [];
        const parsedMilestones = toPublicStoryMilestones(
          rawList as CmsStoryContent["milestones"],
        );
        return {
          storyIntro: intro,
          milestones: parsedMilestones.length > 0 ? parsedMilestones : null,
        };
      }
    }

    const legacyRow = data.find((r) => r.section_key === "editorial_home");
    return extractStoryMilestones(legacyRow?.content);
  } catch {
    return { storyIntro: null, milestones: null };
  }
}

function asObjectRecord(raw: Json | undefined): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  return raw as Record<string, unknown>;
}

/**
 * Fetches all published CMS category blocks (`homepage`, `about_us`, `our_story`,
 * `classes_studio`, `footer`) layered safely onto Samson's curated defaults.
 */
export async function getPublicCmsBundle(): Promise<PublicCmsBundle> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");

  const defaults = getDefaultCmsBundle();
  if (!isSupabaseEnvConfigured()) {
    return defaults;
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("site_content")
      .select("section_key, content")
      .in("section_key", [
        "homepage",
        "about_us",
        "our_story",
        "classes_studio",
        "footer",
        "editorial_home",
      ])
      .eq("is_published", true);

    if (error || !data || data.length === 0) {
      return defaults;
    }

    const byKey = new Map<string, Json>();
    for (const row of data) {
      byKey.set(row.section_key, row.content);
    }

    const legacyRec = asObjectRecord(byKey.get("editorial_home"));

    // 1. Homepage
    const homeRec = asObjectRecord(byKey.get("homepage"));
    const homepage: CmsHomepageContent = {
      ...defaults.homepage,
      ...(homeRec
        ? {
          eyebrow:
            typeof homeRec.eyebrow === "string"
              ? homeRec.eyebrow
              : defaults.homepage.eyebrow,
          headlineLine1:
            typeof homeRec.headlineLine1 === "string"
              ? homeRec.headlineLine1
              : defaults.homepage.headlineLine1,
          headlineLine2:
            typeof homeRec.headlineLine2 === "string"
              ? homeRec.headlineLine2
              : defaults.homepage.headlineLine2,
          headlineAccent:
            typeof homeRec.headlineAccent === "string"
              ? homeRec.headlineAccent
              : defaults.homepage.headlineAccent,
          description:
            typeof homeRec.description === "string"
              ? homeRec.description
              : defaults.homepage.description,
          supportingText:
            typeof homeRec.supportingText === "string"
              ? homeRec.supportingText
              : defaults.homepage.supportingText,
          primaryCtaText:
            typeof homeRec.primaryCtaText === "string"
              ? homeRec.primaryCtaText
              : defaults.homepage.primaryCtaText,
          primaryCtaHref:
            typeof homeRec.primaryCtaHref === "string"
              ? homeRec.primaryCtaHref
              : defaults.homepage.primaryCtaHref,
          secondaryCtaText:
            typeof homeRec.secondaryCtaText === "string"
              ? homeRec.secondaryCtaText
              : defaults.homepage.secondaryCtaText,
          secondaryCtaHref:
            typeof homeRec.secondaryCtaHref === "string"
              ? homeRec.secondaryCtaHref
              : defaults.homepage.secondaryCtaHref,
          featuredTitle:
            typeof homeRec.featuredTitle === "string"
              ? homeRec.featuredTitle
              : defaults.homepage.featuredTitle,
          featuredSubtitle:
            typeof homeRec.featuredSubtitle === "string"
              ? homeRec.featuredSubtitle
              : defaults.homepage.featuredSubtitle,
          featuredImage:
            typeof homeRec.featuredImage === "string"
              ? homeRec.featuredImage
              : defaults.homepage.featuredImage,
          featuredImageAlt:
            typeof homeRec.featuredImageAlt === "string"
              ? homeRec.featuredImageAlt
              : defaults.homepage.featuredImageAlt,
          featuredLink:
            typeof homeRec.featuredLink === "string"
              ? homeRec.featuredLink
              : defaults.homepage.featuredLink,
          backgroundImages: Array.isArray(homeRec.backgroundImages)
            ? (homeRec.backgroundImages as CmsHomepageContent["backgroundImages"])
            : defaults.homepage.backgroundImages,
        }
        : legacyRec
          ? {
            eyebrow:
              typeof legacyRec.heroEyebrow === "string"
                ? legacyRec.heroEyebrow
                : defaults.homepage.eyebrow,
            headlineLine1:
              typeof legacyRec.heroHeadlineLead === "string"
                ? legacyRec.heroHeadlineLead
                : defaults.homepage.headlineLine1,
            headlineAccent:
              typeof legacyRec.heroHeadlineAccent === "string"
                ? legacyRec.heroHeadlineAccent
                : defaults.homepage.headlineAccent,
            description:
              typeof legacyRec.heroDescription === "string"
                ? legacyRec.heroDescription
                : defaults.homepage.description,
          }
          : {}),
    };

    // 2. About Us
    const aboutRec = asObjectRecord(byKey.get("about_us"));
    const about: CmsAboutContent = {
      ...defaults.about,
      ...(aboutRec
        ? {
          eyebrow:
            typeof aboutRec.eyebrow === "string"
              ? aboutRec.eyebrow
              : defaults.about.eyebrow,
          headingLine1:
            typeof aboutRec.headingLine1 === "string"
              ? aboutRec.headingLine1
              : defaults.about.headingLine1,
          headingAccent:
            typeof aboutRec.headingAccent === "string"
              ? aboutRec.headingAccent
              : defaults.about.headingAccent,
          paragraphs:
            Array.isArray(aboutRec.paragraphs) &&
              aboutRec.paragraphs.length > 0
              ? (aboutRec.paragraphs as string[])
              : defaults.about.paragraphs,
          highlightStatement:
            typeof aboutRec.highlightStatement === "string"
              ? aboutRec.highlightStatement
              : defaults.about.highlightStatement,
          supportingPoints:
            Array.isArray(aboutRec.supportingPoints) &&
              aboutRec.supportingPoints.length > 0
              ? (aboutRec.supportingPoints as CmsAboutContent["supportingPoints"])
              : defaults.about.supportingPoints,
          images:
            Array.isArray(aboutRec.images) && aboutRec.images.length > 0
              ? (aboutRec.images as CmsAboutContent["images"])
              : defaults.about.images,
        }
        : legacyRec
          ? {
            eyebrow:
              typeof legacyRec.aboutEyebrow === "string"
                ? legacyRec.aboutEyebrow
                : defaults.about.eyebrow,
            headingLine1:
              typeof legacyRec.aboutHeading === "string"
                ? legacyRec.aboutHeading
                : defaults.about.headingLine1,
            paragraphs:
              typeof legacyRec.aboutDescription === "string" &&
                legacyRec.aboutDescription.trim()
                ? [legacyRec.aboutDescription, ...defaults.about.paragraphs.slice(1)]
                : defaults.about.paragraphs,
          }
          : {}),
    };

    // 3. Our Story
    const storyRec = asObjectRecord(byKey.get("our_story"));
    const legacyStory = extractStoryMilestones(byKey.get("editorial_home"));
    const story: CmsStoryContent = {
      ...defaults.story,
      ...(storyRec
        ? {
          eyebrow:
            typeof storyRec.eyebrow === "string"
              ? storyRec.eyebrow
              : defaults.story.eyebrow,
          heading:
            typeof storyRec.heading === "string"
              ? storyRec.heading
              : defaults.story.heading,
          intro:
            typeof storyRec.intro === "string"
              ? storyRec.intro
              : defaults.story.intro,
          milestones:
            Array.isArray(storyRec.milestones) &&
              storyRec.milestones.length > 0
              ? (storyRec.milestones as CmsStoryContent["milestones"])
              : defaults.story.milestones,
        }
        : {
          intro: legacyStory.storyIntro ?? defaults.story.intro,
          milestones: Array.isArray(legacyRec?.milestones)
            ? (legacyRec.milestones as CmsStoryContent["milestones"])
            : defaults.story.milestones,
        }),
    };

    // 4. Classes & Studio Copy
    const csRec = asObjectRecord(byKey.get("classes_studio"));
    const classesStudio: CmsClassesStudioContent = {
      ...defaults.classesStudio,
      ...(csRec
        ? {
          classesEyebrow:
            typeof csRec.classesEyebrow === "string"
              ? csRec.classesEyebrow
              : defaults.classesStudio.classesEyebrow,
          classesHeading:
            typeof csRec.classesHeading === "string"
              ? csRec.classesHeading
              : defaults.classesStudio.classesHeading,
          classesHeadingAccent:
            typeof csRec.classesHeadingAccent === "string"
              ? csRec.classesHeadingAccent
              : defaults.classesStudio.classesHeadingAccent,
          classesDescription:
            typeof csRec.classesDescription === "string"
              ? csRec.classesDescription
              : defaults.classesStudio.classesDescription,
          studioEyebrow:
            typeof csRec.studioEyebrow === "string"
              ? csRec.studioEyebrow
              : defaults.classesStudio.studioEyebrow,
          studioHeading:
            typeof csRec.studioHeading === "string"
              ? csRec.studioHeading
              : defaults.classesStudio.studioHeading,
          studioHeadingAccent:
            typeof csRec.studioHeadingAccent === "string"
              ? csRec.studioHeadingAccent
              : defaults.classesStudio.studioHeadingAccent,
          studioDescription:
            typeof csRec.studioDescription === "string"
              ? csRec.studioDescription
              : defaults.classesStudio.studioDescription,
          studioSupportingNote:
            typeof csRec.studioSupportingNote === "string"
              ? csRec.studioSupportingNote
              : defaults.classesStudio.studioSupportingNote,
          studioSupportingImages: Array.isArray(csRec.studioSupportingImages)
            ? (csRec.studioSupportingImages as CmsClassesStudioContent["studioSupportingImages"])
            : defaults.classesStudio.studioSupportingImages,
        }
        : {}),
    };

    // 5. Footer
    const footerRec = asObjectRecord(byKey.get("footer"));
    const footer: CmsFooterContent = {
      ...defaults.footer,
      ...(footerRec
        ? {
          description:
            typeof footerRec.description === "string"
              ? footerRec.description
              : defaults.footer.description,
          copyrightText:
            typeof footerRec.copyrightText === "string"
              ? footerRec.copyrightText
              : defaults.footer.copyrightText,
          supportingLinks: Array.isArray(footerRec.supportingLinks)
            ? (footerRec.supportingLinks as CmsFooterContent["supportingLinks"])
            : defaults.footer.supportingLinks,
        }
        : {}),
    };

    return {
      homepage,
      about,
      story,
      classesStudio,
      footer,
    };
  } catch {
    return defaults;
  }
}

/**
 * Fetches published gallery & video showcase entries from `gallery_items`.
 */
export async function getPublicGalleryItemsResult(): Promise<
  PublicQueryResult<PublicGalleryItem>
> {
  "use cache";
  cacheTag("gallery");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return { items: [], hasError: false, schemaMissing: false, unconfigured: true };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("gallery_items")
      .select(
        "id, title, subheading, description, media_type, media_url, thumbnail_url, category",
      )
      .eq("is_published", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingPublicRelation(error)) {
        return {
          items: [],
          hasError: false,
          schemaMissing: true,
          unconfigured: false,
        };
      }
      logServerError("public.query.gallery_items", error);
      return {
        items: [],
        hasError: true,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    if (!data) {
      return {
        items: [],
        hasError: false,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    const items: PublicGalleryItem[] = [];
    for (const row of data) {
      const mediaType =
        row.media_type === "image" ||
          row.media_type === "video_upload" ||
          row.media_type === "youtube" ||
          row.media_type === "instagram_reel"
          ? row.media_type
          : null;
      if (!mediaType) continue;

      items.push({
        id: row.id,
        title: row.title,
        subheading:
          typeof row.subheading === "string" ? row.subheading.trim() || null : null,
        description: row.description?.trim() || null,
        mediaType,
        mediaUrl: row.media_url,
        thumbnailUrl: row.thumbnail_url?.trim() || null,
        category: row.category?.trim() || null,
      });
    }
    return { items, hasError: false, schemaMissing: false, unconfigured: false };
  } catch (err) {
    logServerError("public.query.gallery_items_exception", err);
    return { items: [], hasError: true, schemaMissing: false, unconfigured: false };
  }
}

export async function getPublicGalleryItems(): Promise<PublicGalleryItem[]> {
  const res = await getPublicGalleryItemsResult();
  return res.items;
}

function normalizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter((entry) => entry.length > 0);
}

/**
 * Fetches active Events (`studio_items`) with error/empty differentiation.
 */
export async function getPublicEventsResult(): Promise<
  PublicQueryResult<PublicEventItem>
> {
  "use cache";
  cacheTag("studio");
  cacheLife("hours");

  if (!isSupabaseEnvConfigured()) {
    return { items: [], hasError: false, schemaMissing: false, unconfigured: true };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("studio_items")
      .select(
        "id, header, subheading, description, link, thumbnail_url, images, videos, bullet_points",
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      if (isMissingPublicRelation(error)) {
        return {
          items: [],
          hasError: false,
          schemaMissing: true,
          unconfigured: false,
        };
      }
      logServerError("public.query.studio_items", error);
      return {
        items: [],
        hasError: true,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    if (!data) {
      return {
        items: [],
        hasError: false,
        schemaMissing: false,
        unconfigured: false,
      };
    }

    const items = data.map((row) => {
      const legacyThumb = row.thumbnail_url?.trim() || null;
      const galleryImages = normalizeStringList(
        (row as { images?: unknown }).images,
      );
      const resolvedImages =
        galleryImages.length > 0
          ? galleryImages
          : legacyThumb
            ? [legacyThumb]
            : [];
      const bulletPoints = normalizeStringList(
        (row as { bullet_points?: unknown }).bullet_points,
      );
      const videos = normalizeStringList(
        (row as { videos?: unknown }).videos,
      );

      return {
        id: row.id,
        header: row.header,
        subheading: row.subheading?.trim() || null,
        description: row.description?.trim() || null,
        bulletPoints,
        images: resolvedImages,
        videos,
        thumbnailUrl: resolvedImages[0] ?? legacyThumb,
        safeLink: sanitizeHttpUrl(row.link),
      };
    });

    return { items, hasError: false, schemaMissing: false, unconfigured: false };
  } catch (err) {
    logServerError("public.query.studio_items_exception", err);
    return { items: [], hasError: true, schemaMissing: false, unconfigured: false };
  }
}

export async function getPublicEvents(): Promise<PublicEventItem[]> {
  const res = await getPublicEventsResult();
  return res.items;
}
