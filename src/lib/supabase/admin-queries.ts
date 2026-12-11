import type { PostgrestError } from "@supabase/supabase-js";
import { isSupabaseConfigured, requireAdmin } from "@/lib/auth/helpers";
import {
  getDefaultCmsBundle,
  type CmsAboutContent,
  type CmsClassesStudioContent,
  type CmsFooterContent,
  type CmsHomepageContent,
  type CmsSectionKey,
  type CmsStoryContent,
} from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logServerError } from "@/lib/utils/logger";
import type { Database, Json } from "../../../supabase/types/database.types";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/supabase/admin-queries.ts must only be imported on the server.",
  );
}

export type MusicClassRow = Database["public"]["Tables"]["music_classes"]["Row"];
export type StudioItemRow = Database["public"]["Tables"]["studio_items"]["Row"];
export type TestimonialRow = Database["public"]["Tables"]["testimonials"]["Row"];
export type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
export type SiteContentRow = Database["public"]["Tables"]["site_content"]["Row"];
export type SiteSettingsRow = Database["public"]["Tables"]["site_settings"]["Row"];
export type SocialLinkRow = Database["public"]["Tables"]["social_links"]["Row"];
export type MediaLibraryRow = Database["public"]["Tables"]["media_library"]["Row"];
export type GalleryItemRow = Database["public"]["Tables"]["gallery_items"]["Row"];

export interface AdminQueryResult<T> {
  data: T;
  error: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

export interface EditorialContentPayload {
  heroEyebrow: string;
  heroHeadlineLead: string;
  heroHeadlineAccent: string;
  heroDescription: string;
  aboutEyebrow: string;
  aboutHeading: string;
  aboutDescription: string;
  storyIntro: string;
  milestones: Array<{
    id: string;
    year: string;
    phase: string;
    title: string;
    description: string;
    imageSrc?: string;
    imageAlt?: string;
  }>;
}

export {
  getAdminDashboardData,
  normalizeMonthChartRange,
  normalizeTrafficRange,
  type AdminDashboardQueryInput,
  type AnalyticsBucketPoint,
  type AnalyticsFilterSelection,
  type DashboardMetrics,
  type DashboardTimeRange,
  type InstrumentDistributionPoint,
  type MonthChartRange,
  type TrafficFilterRange,
} from "@/lib/supabase/dashboard-analytics";

export interface IntegrationStatusItem {
  id: string;
  label: string;
  configured: boolean;
  detail: string;
}

function isMissingTableError(error: PostgrestError | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message.toLowerCase().includes("does not exist") ||
    error.message.toLowerCase().includes("could not find the table")
  );
}

/**
 * Returns a server-only Supabase client after enforcing admin authorization.
 * Uses the Service Role client when `SUPABASE_SERVICE_ROLE_KEY` is present so
 * admin reads bypass RLS, falling back to the authenticated request client.
 */
export async function getAuthorizedAdminClient() {
  const admin = await requireAdmin();
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const client = hasServiceRole ? createAdminClient() : await createClient();
  return { admin, client };
}

function mapSupabaseError<T>(
  fallbackData: T,
  error: PostgrestError | null,
  tableLabel: string,
): AdminQueryResult<T> {
  if (!error) {
    return {
      data: fallbackData,
      error: null,
      schemaMissing: false,
      unconfigured: false,
    };
  }

  if (isMissingTableError(error)) {
    logServerError(`admin.query.${tableLabel}.missing_relation`, error);
    return {
      data: fallbackData,
      error: "Unable to load this section right now. Please try again shortly.",
      schemaMissing: false,
      unconfigured: false,
    };
  }

  logServerError(`admin.query.${tableLabel}`, error);

  return {
    data: fallbackData,
    error: "Something went wrong while loading this information. Please try again.",
    schemaMissing: false,
    unconfigured: false,
  };
}


function normalizeMusicClassRow(row: Partial<MusicClassRow> & { id: string; name: string }): MusicClassRow {
  return {
    id: row.id,
    name: row.name,
    short_description: row.short_description ?? null,
    description: row.description ?? null,
    images: Array.isArray(row.images) ? row.images : null,
    category: row.category ?? null,
    instructor_name: row.instructor_name ?? null,
    instrument_name: row.instrument_name ?? null,
    instrument_description: row.instrument_description ?? null,
    instrument_image: row.instrument_image ?? null,
    instrument_info: row.instrument_info ?? null,
    duration: row.duration ?? null,
    schedule: row.schedule ?? null,
    pricing: row.pricing ?? null,
    enrollment_status: row.enrollment_status ?? "open",
    is_active: Boolean(row.is_active),
    display_order: typeof row.display_order === "number" ? row.display_order : 0,
    created_at: row.created_at ?? row.updated_at ?? "",
    updated_at: row.updated_at ?? row.created_at ?? "",
  };
}

export interface AdminClassesPayload {
  classes: MusicClassRow[];
  leadCountByClass: Record<string, number>;
  extendedSchemaMissing: boolean;
}

export async function getAdminClasses(): Promise<
  AdminQueryResult<AdminClassesPayload>
> {
  const emptyPayload: AdminClassesPayload = {
    classes: [],
    leadCountByClass: {},
    extendedSchemaMissing: false,
  };

  if (!isSupabaseConfigured()) {
    return { data: emptyPayload, error: null, schemaMissing: false, unconfigured: true };
  }

  const { client } = await getAuthorizedAdminClient();
  const [classesRes, leadsRes] = await Promise.all([
    client
      .from("music_classes")
      .select("*")
      .order("display_order", { ascending: true }),
    client.from("leads").select("instrument"),
  ]);

  if (classesRes.error) {
    return mapSupabaseError(emptyPayload, classesRes.error, "music_classes");
  }

  const rows = classesRes.data ?? [];
  const extendedSchemaMissing =
    rows.length > 0 &&
    (!Object.prototype.hasOwnProperty.call(rows[0], "short_description") ||
      !Object.prototype.hasOwnProperty.call(rows[0], "instrument_name"));

  const leadCountByClass: Record<string, number> = {};
  if (!leadsRes.error && leadsRes.data) {
    for (const lead of leadsRes.data) {
      const key = lead.instrument?.trim().toLowerCase();
      if (key) {
        leadCountByClass[key] = (leadCountByClass[key] ?? 0) + 1;
      }
    }
  }

  return {
    data: {
      classes: rows.map((row) => normalizeMusicClassRow(row)),
      leadCountByClass,
      extendedSchemaMissing,
    },
    error: null,
    schemaMissing: false,
    unconfigured: false,
  };
}

export interface AdminTestimonialsPayload {
  testimonials: TestimonialRow[];
  extendedSchemaMissing: boolean;
}

function normalizeTestimonialRow(
  row: Partial<TestimonialRow> & {
    id: string;
    quote: string;
    author_label: string;
    instrument: string;
  },
): TestimonialRow {
  return {
    id: row.id,
    quote: row.quote,
    author_label: row.author_label,
    instrument: row.instrument,
    relationship: row.relationship ?? null,
    avatar_url: row.avatar_url ?? null,
    is_active: Boolean(row.is_active),
    display_order: typeof row.display_order === "number" ? row.display_order : 0,
    created_at: row.created_at ?? row.updated_at ?? "",
    updated_at: row.updated_at ?? row.created_at ?? "",
  };
}

export async function getAdminTestimonials(): Promise<
  AdminQueryResult<AdminTestimonialsPayload>
> {
  const emptyPayload: AdminTestimonialsPayload = {
    testimonials: [],
    extendedSchemaMissing: false,
  };
  if (!isSupabaseConfigured()) {
    return {
      data: emptyPayload,
      error: null,
      schemaMissing: false,
      unconfigured: true,
    };
  }
  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("testimonials")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) return mapSupabaseError(emptyPayload, error, "testimonials");

  const rows = data ?? [];
  const extendedSchemaMissing =
    rows.length > 0 &&
    (!Object.prototype.hasOwnProperty.call(rows[0], "relationship") ||
      !Object.prototype.hasOwnProperty.call(rows[0], "avatar_url"));

  return {
    data: {
      testimonials: rows.map((row) => normalizeTestimonialRow(row)),
      extendedSchemaMissing,
    },
    error: null,
    schemaMissing: false,
    unconfigured: false,
  };
}

export interface AdminLeadsPayload {
  leads: LeadRow[];
  classNames: string[];
}

function normalizeLeadRow(
  row: Partial<LeadRow> & {
    id: string;
    email: string;
    status: string;
    created_at: string;
  },
): LeadRow {
  const inferredLeadSource =
    row.lead_source === "link" || row.source === "link_capture"
      ? "link"
      : "form";

  return {
    id: row.id,
    name: row.name?.trim() || null,
    phone: row.phone?.trim() || null,
    email: row.email,
    instrument: row.instrument?.trim() || null,
    preferred: row.preferred?.trim() || null,
    location: row.location?.trim() || null,
    message: row.message ?? null,
    source: row.source ?? "contact_section",
    lead_source: inferredLeadSource,
    event_type:
      row.event_type?.trim() ||
      (inferredLeadSource === "form" ? row.instrument?.trim() || null : null),
    event_name: row.event_name?.trim() || null,
    event_date: row.event_date?.trim() || null,
    destination_url: row.destination_url?.trim() || null,
    status: row.status,
    notes: row.notes ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at ?? row.created_at,
  };
}

export async function getAdminLeads(): Promise<
  AdminQueryResult<AdminLeadsPayload>
> {
  const emptyPayload: AdminLeadsPayload = { leads: [], classNames: [] };
  if (!isSupabaseConfigured()) {
    return {
      data: emptyPayload,
      error: null,
      schemaMissing: false,
      unconfigured: true,
    };
  }
  const { client } = await getAuthorizedAdminClient();
  const [leadsRes, classesRes] = await Promise.all([
    client.from("leads").select("*").order("created_at", { ascending: false }),
    client
      .from("music_classes")
      .select("name")
      .order("display_order", { ascending: true }),
  ]);

  if (leadsRes.error) return mapSupabaseError(emptyPayload, leadsRes.error, "leads");

  const classNames = Array.from(
    new Set(
      (classesRes.data ?? [])
        .map((c) => c.name?.trim())
        .filter((n): n is string => Boolean(n)),
    ),
  );

  return {
    data: {
      leads: (leadsRes.data ?? []).map((row) => normalizeLeadRow(row)),
      classNames,
    },
    error: null,
    schemaMissing: false,
    unconfigured: false,
  };
}

export async function getAdminStudioItems(): Promise<AdminQueryResult<StudioItemRow[]>> {
  if (!isSupabaseConfigured()) {
    return { data: [], error: null, schemaMissing: false, unconfigured: true };
  }
  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("studio_items")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) return mapSupabaseError([], error, "studio_items");
  return { data: data ?? [], error: null, schemaMissing: false, unconfigured: false };
}

export function getDefaultEditorialContent(): EditorialContentPayload {
  return {
    heroEyebrow: "STUDIO & ONLINE Â· MUSIC CONSERVATORY",
    heroHeadlineLead: "Where Music Becomes",
    heroHeadlineAccent: "Your Language",
    heroDescription:
      "One-on-one mentorship, calm acoustic rooms, and structured musicianship tailored to how you listen, practice, and grow.",
    aboutEyebrow: "WHO WE ARE",
    aboutHeading: "Music Education Built Around Each Learner",
    aboutDescription:
      "Every musician arrives with a distinct ear and pace. Our faculty blends classical foundations with modern repertoire in quiet studio spaces and live remote sessions.",
    storyIntro:
      `${siteConfig.name} began with a simple idea: quality music education should feel welcoming, not intimidating. Explore the chapters shaping how our students learn, listen, and grow together.`,
    milestones: siteConfig.storyTimeline.map((item) => ({
      id: item.id,
      year: item.year,
      phase: item.phase,
      title: item.title,
      description: item.description,
    })),
  };
}

function parseEditorialJson(raw: Json | undefined): EditorialContentPayload | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  if (typeof record.heroHeadlineLead !== "string") {
    return null;
  }
  const defaults = getDefaultEditorialContent();
  return {
    heroEyebrow:
      typeof record.heroEyebrow === "string"
        ? record.heroEyebrow
        : defaults.heroEyebrow,
    heroHeadlineLead: record.heroHeadlineLead,
    heroHeadlineAccent:
      typeof record.heroHeadlineAccent === "string"
        ? record.heroHeadlineAccent
        : defaults.heroHeadlineAccent,
    heroDescription:
      typeof record.heroDescription === "string"
        ? record.heroDescription
        : defaults.heroDescription,
    aboutEyebrow:
      typeof record.aboutEyebrow === "string"
        ? record.aboutEyebrow
        : defaults.aboutEyebrow,
    aboutHeading:
      typeof record.aboutHeading === "string"
        ? record.aboutHeading
        : defaults.aboutHeading,
    aboutDescription:
      typeof record.aboutDescription === "string"
        ? record.aboutDescription
        : defaults.aboutDescription,
    storyIntro:
      typeof record.storyIntro === "string"
        ? record.storyIntro
        : defaults.storyIntro,
    milestones: Array.isArray(record.milestones)
      ? (record.milestones as EditorialContentPayload["milestones"])
      : defaults.milestones,
  };
}

export async function getAdminEditorialContent(): Promise<
  AdminQueryResult<EditorialContentPayload | null>
> {
  if (!isSupabaseConfigured()) {
    return { data: null, error: null, schemaMissing: false, unconfigured: true };
  }

  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("site_content")
    .select("*")
    .eq("section_key", "editorial_home")
    .maybeSingle();

  if (error) return mapSupabaseError(null, error, "site_content");
  return {
    data: parseEditorialJson(data?.content),
    error: null,
    schemaMissing: false,
    unconfigured: false,
  };
}

export async function getAdminSiteSettings(): Promise<
  AdminQueryResult<SiteSettingsRow | null>
> {
  if (!isSupabaseConfigured()) {
    return { data: null, error: null, schemaMissing: false, unconfigured: true };
  }

  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("site_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  if (error) return mapSupabaseError(null, error, "site_settings");
  return { data: data ?? null, error: null, schemaMissing: false, unconfigured: false };
}

export async function getAdminBranchLocations() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("site_content")
    .select("content")
    .eq("section_key", "branch_locations")
    .maybeSingle();

  if (error || !data?.content || typeof data.content !== "object" || Array.isArray(data.content)) {
    return null;
  }
  const raw = (data.content as Record<string, unknown>).branches;
  return Array.isArray(raw) ? raw : null;
}

export async function getAdminSocialLinks(): Promise<
  AdminQueryResult<SocialLinkRow[]>
> {
  if (!isSupabaseConfigured()) {
    return { data: [], error: null, schemaMissing: false, unconfigured: true };
  }

  const { client } = await getAuthorizedAdminClient();
  const { data, error } = await client
    .from("social_links")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) return mapSupabaseError([], error, "social_links");
  return {
    data: data ?? [],
    error: null,
    schemaMissing: false,
    unconfigured: false,
  };
}

export function getServerIntegrationStatuses(): IntegrationStatusItem[] {
  return [
    {
      id: "supabase-public",
      label: "Supabase Project & Auth",
      configured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
      ),
      detail: "Uses NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY",
    },
    {
      id: "supabase-admin",
      label: "Supabase Service Role",
      configured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
      detail: "Server-only key for admin mutations and /api/leads writes",
    },
    {
      id: "turnstile",
      label: "Cloudflare Turnstile",
      configured: Boolean(
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
        process.env.TURNSTILE_SECRET_KEY?.trim(),
      ),
      detail: "Invisible spam protection on contact enquiries",
    },
    {
      id: "upstash",
      label: "Upstash Redis Rate Limit",
      configured: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
        process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
      ),
      detail: "Enforces 3 lead requests per IP per hour",
    },
    {
      id: "resend",
      label: "Resend Email Alerts",
      configured: Boolean(
        process.env.RESEND_API_KEY?.trim() &&
        process.env.RESEND_FROM_EMAIL?.trim() &&
        process.env.OWNER_EMAIL?.trim(),
      ),
      detail: "Delivers instant enquiry notifications to the academy owner",
    },
    {
      id: "revalidation",
      label: "On-Demand Revalidation",
      configured: Boolean(process.env.REVALIDATION_SECRET?.trim()),
      detail: "Protects POST /api/revalidate cache-purge webhook",
    },
  ];
}

export interface AdminCmsSectionRecord<T> {
  sectionKey: CmsSectionKey;
  hasDbRow: boolean;
  isPublished: boolean;
  updatedAt: string | null;
  content: T;
}

export interface AdminCmsWorkspaceData {
  unconfigured: boolean;
  siteContentError: string | null;
  siteContentSchemaMissing: boolean;
  studioItems: StudioItemRow[];
  studioError: string | null;
  studioSchemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  mediaError: string | null;
  mediaSchemaMissing: boolean;
  galleryItems: GalleryItemRow[];
  galleryError: string | null;
  gallerySchemaMissing: boolean;
  sections: {
    homepage: AdminCmsSectionRecord<CmsHomepageContent>;
    about_us: AdminCmsSectionRecord<CmsAboutContent>;
    our_story: AdminCmsSectionRecord<CmsStoryContent>;
    classes_studio: AdminCmsSectionRecord<CmsClassesStudioContent>;
    footer: AdminCmsSectionRecord<CmsFooterContent>;
  };
}

function mergeCmsContentRecord<T extends object>(
  defaults: T,
  raw: Json | undefined,
): T {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }
  return { ...defaults, ...(raw as Partial<T>) };
}

export async function getAdminCmsWorkspaceData(): Promise<AdminCmsWorkspaceData> {
  const defaults = getDefaultCmsBundle();

  const buildDefaultSections = (): AdminCmsWorkspaceData["sections"] => ({
    homepage: {
      sectionKey: "homepage",
      hasDbRow: false,
      isPublished: false,
      updatedAt: null,
      content: defaults.homepage,
    },
    about_us: {
      sectionKey: "about_us",
      hasDbRow: false,
      isPublished: false,
      updatedAt: null,
      content: defaults.about,
    },
    our_story: {
      sectionKey: "our_story",
      hasDbRow: false,
      isPublished: false,
      updatedAt: null,
      content: defaults.story,
    },
    classes_studio: {
      sectionKey: "classes_studio",
      hasDbRow: false,
      isPublished: false,
      updatedAt: null,
      content: defaults.classesStudio,
    },
    footer: {
      sectionKey: "footer",
      hasDbRow: false,
      isPublished: false,
      updatedAt: null,
      content: defaults.footer,
    },
  });

  if (!isSupabaseConfigured()) {
    return {
      unconfigured: true,
      siteContentError: null,
      siteContentSchemaMissing: false,
      studioItems: [],
      studioError: null,
      studioSchemaMissing: false,
      mediaLibrary: [],
      mediaError: null,
      mediaSchemaMissing: false,
      galleryItems: [],
      galleryError: null,
      gallerySchemaMissing: false,
      sections: buildDefaultSections(),
    };
  }

  const { client } = await getAuthorizedAdminClient();
  const [contentRes, studioRes, mediaRes, galleryRes] = await Promise.all([
    client.from("site_content").select("*"),
    client
      .from("studio_items")
      .select("*")
      .order("display_order", { ascending: true }),
    client
      .from("media_library")
      .select("*")
      .order("created_at", { ascending: false }),
    client
      .from("gallery_items")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),
  ]);

  const sections = buildDefaultSections();
  let siteContentError: string | null = null;
  let siteContentSchemaMissing = false;

  if (contentRes.error) {
    siteContentSchemaMissing = isMissingTableError(contentRes.error);
    if (!siteContentSchemaMissing) {
      logServerError("admin.cms.site_content", contentRes.error);
    }
    siteContentError = siteContentSchemaMissing
      ? 'Table "site_content" does not exist in your Supabase project yet.'
      : "Something went wrong while loading website content.";
  } else {
    const byKey = new Map<string, SiteContentRow>();
    for (const row of contentRes.data ?? []) {
      byKey.set(row.section_key, row);
    }

    const legacy = byKey.get("editorial_home");
    const legacyParsed = parseEditorialJson(legacy?.content);

    const homeRow = byKey.get("homepage");
    if (homeRow) {
      sections.homepage = {
        sectionKey: "homepage",
        hasDbRow: true,
        isPublished: homeRow.is_published,
        updatedAt: homeRow.updated_at,
        content: mergeCmsContentRecord(defaults.homepage, homeRow.content),
      };
    } else if (legacyParsed && legacy) {
      sections.homepage = {
        sectionKey: "homepage",
        hasDbRow: true,
        isPublished: legacy.is_published,
        updatedAt: legacy.updated_at,
        content: {
          ...defaults.homepage,
          eyebrow: legacyParsed.heroEyebrow,
          headlineLine1: legacyParsed.heroHeadlineLead,
          headlineAccent: legacyParsed.heroHeadlineAccent,
          description: legacyParsed.heroDescription,
        },
      };
    }

    const aboutRow = byKey.get("about_us");
    if (aboutRow) {
      sections.about_us = {
        sectionKey: "about_us",
        hasDbRow: true,
        isPublished: aboutRow.is_published,
        updatedAt: aboutRow.updated_at,
        content: mergeCmsContentRecord(defaults.about, aboutRow.content),
      };
    } else if (legacyParsed && legacy) {
      sections.about_us = {
        sectionKey: "about_us",
        hasDbRow: true,
        isPublished: legacy.is_published,
        updatedAt: legacy.updated_at,
        content: {
          ...defaults.about,
          eyebrow: legacyParsed.aboutEyebrow,
          headingLine1: legacyParsed.aboutHeading,
          paragraphs: [
            legacyParsed.aboutDescription,
            ...defaults.about.paragraphs.slice(1),
          ],
        },
      };
    }

    const storyRow = byKey.get("our_story");
    if (storyRow) {
      sections.our_story = {
        sectionKey: "our_story",
        hasDbRow: true,
        isPublished: storyRow.is_published,
        updatedAt: storyRow.updated_at,
        content: mergeCmsContentRecord(defaults.story, storyRow.content),
      };
    } else if (legacyParsed && legacy) {
      sections.our_story = {
        sectionKey: "our_story",
        hasDbRow: true,
        isPublished: legacy.is_published,
        updatedAt: legacy.updated_at,
        content: {
          ...defaults.story,
          intro: legacyParsed.storyIntro,
          milestones: legacyParsed.milestones,
        },
      };
    }

    const csRow = byKey.get("classes_studio");
    if (csRow) {
      sections.classes_studio = {
        sectionKey: "classes_studio",
        hasDbRow: true,
        isPublished: csRow.is_published,
        updatedAt: csRow.updated_at,
        content: mergeCmsContentRecord(defaults.classesStudio, csRow.content),
      };
    }

    const footerRow = byKey.get("footer");
    if (footerRow) {
      sections.footer = {
        sectionKey: "footer",
        hasDbRow: true,
        isPublished: footerRow.is_published,
        updatedAt: footerRow.updated_at,
        content: mergeCmsContentRecord(defaults.footer, footerRow.content),
      };
    }
  }

  const studioMapped = studioRes.error
    ? mapSupabaseError<StudioItemRow[]>([], studioRes.error, "studio_items")
    : null;
  const mediaMapped = mediaRes.error
    ? mapSupabaseError<MediaLibraryRow[]>([], mediaRes.error, "media_library")
    : null;
  const galleryMapped = galleryRes.error
    ? mapSupabaseError<GalleryItemRow[]>([], galleryRes.error, "gallery_items")
    : null;

  return {
    unconfigured: false,
    siteContentError,
    siteContentSchemaMissing,
    studioItems: studioRes.error ? [] : (studioRes.data ?? []),
    studioError: studioMapped?.error ?? null,
    studioSchemaMissing: studioMapped?.schemaMissing ?? false,
    mediaLibrary: mediaRes.error ? [] : (mediaRes.data ?? []),
    mediaError: mediaMapped?.error ?? null,
    mediaSchemaMissing: mediaMapped?.schemaMissing ?? false,
    galleryItems: galleryRes.error ? [] : (galleryRes.data ?? []),
    galleryError: galleryMapped?.error ?? null,
    gallerySchemaMissing: galleryMapped?.schemaMissing ?? false,
    sections,
  };
}

export interface AdminClassManagementWorkspaceData {
  unconfigured: boolean;
  performances: GalleryItemRow[];
  performancesError: string | null;
  performancesSchemaMissing: boolean;
  events: StudioItemRow[];
  eventsError: string | null;
  eventsSchemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  mediaError: string | null;
  mediaSchemaMissing: boolean;
  extendedColumnsMissing: boolean;
}

function normalizeAdminStudioRow(row: StudioItemRow): StudioItemRow {
  const legacyThumb = row.thumbnail_url?.trim() || null;
  const images = Array.isArray(row.images)
    ? row.images.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : legacyThumb
      ? [legacyThumb]
      : [];
  const videos = Array.isArray(row.videos)
    ? row.videos.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : [];
  const bulletPoints = Array.isArray(row.bullet_points)
    ? row.bullet_points.filter(
      (s): s is string => typeof s === "string" && s.trim().length > 0,
    )
    : [];

  return {
    ...row,
    bullet_points: bulletPoints,
    images,
    videos,
    thumbnail_url: images[0] ?? legacyThumb,
  };
}

function normalizeAdminGalleryRow(row: GalleryItemRow): GalleryItemRow {
  return {
    ...row,
    subheading: typeof row.subheading === "string" ? row.subheading : null,
  };
}

export async function getAdminClassManagementData(): Promise<AdminClassManagementWorkspaceData> {
  if (!isSupabaseConfigured()) {
    return {
      unconfigured: true,
      performances: [],
      performancesError: null,
      performancesSchemaMissing: false,
      events: [],
      eventsError: null,
      eventsSchemaMissing: false,
      mediaLibrary: [],
      mediaError: null,
      mediaSchemaMissing: false,
      extendedColumnsMissing: false,
    };
  }

  const { client } = await getAuthorizedAdminClient();
  const [galleryRes, studioRes, mediaRes] = await Promise.all([
    client
      .from("gallery_items")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),
    client
      .from("studio_items")
      .select("*")
      .order("display_order", { ascending: true }),
    client
      .from("media_library")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const galleryMapped = galleryRes.error
    ? mapSupabaseError<GalleryItemRow[]>([], galleryRes.error, "gallery_items")
    : null;
  const studioMapped = studioRes.error
    ? mapSupabaseError<StudioItemRow[]>([], studioRes.error, "studio_items")
    : null;
  const mediaMapped = mediaRes.error
    ? mapSupabaseError<MediaLibraryRow[]>([], mediaRes.error, "media_library")
    : null;

  const rawPerformances = galleryRes.error ? [] : (galleryRes.data ?? []);
  const rawEvents = studioRes.error ? [] : (studioRes.data ?? []);

  const missingPerfSubheading =
    rawPerformances.length > 0 &&
    !Object.prototype.hasOwnProperty.call(rawPerformances[0], "subheading");
  const missingEventCols =
    rawEvents.length > 0 &&
    (!Object.prototype.hasOwnProperty.call(rawEvents[0], "bullet_points") ||
      !Object.prototype.hasOwnProperty.call(rawEvents[0], "images") ||
      !Object.prototype.hasOwnProperty.call(rawEvents[0], "videos"));

  return {
    unconfigured: false,
    performances: rawPerformances.map(normalizeAdminGalleryRow),
    performancesError: galleryMapped?.error ?? null,
    performancesSchemaMissing: galleryMapped?.schemaMissing ?? false,
    events: rawEvents.map(normalizeAdminStudioRow),
    eventsError: studioMapped?.error ?? null,
    eventsSchemaMissing: studioMapped?.schemaMissing ?? false,
    mediaLibrary: mediaRes.error ? [] : (mediaRes.data ?? []),
    mediaError: mediaMapped?.error ?? null,
    mediaSchemaMissing: mediaMapped?.schemaMissing ?? false,
    extendedColumnsMissing: missingPerfSubheading || missingEventCols,
  };
}
