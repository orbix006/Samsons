import type { PostgrestError } from "@supabase/supabase-js";
import { isSupabaseConfigured, requireAdmin } from "@/lib/auth/helpers";
import { siteConfig } from "@/lib/config/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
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

export type DashboardTimeRange = "today" | "7d" | "30d" | "all";

export interface AnalyticsBucketPoint {
  key: string;
  label: string;
  value: number;
}

export interface DashboardMetrics {
  range: DashboardTimeRange;
  classesTotal: number | null;
  classesActive: number | null;
  testimonialsTotal: number | null;
  testimonialsActive: number | null;
  leadsTotal: number | null;
  leadsInPeriod: number | null;
  leadsNew: number | null;
  studioTotal: number | null;
  studioActive: number | null;
  uniqueUsersInPeriod: number | null;
  visitorSeries: AnalyticsBucketPoint[];
  leadSeries: AnalyticsBucketPoint[];
  visitorError: string | null;
  visitorSchemaMissing: boolean;
  leadsError: string | null;
  leadsSchemaMissing: boolean;
  recentLeads: LeadRow[];
  errors: string[];
  missingTables: string[];
}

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
    return {
      data: fallbackData,
      error: `Table "${tableLabel}" does not exist in your Supabase project yet.`,
      schemaMissing: true,
      unconfigured: false,
    };
  }

  return {
    data: fallbackData,
    error: error.message || `Failed to load ${tableLabel}.`,
    schemaMissing: false,
    unconfigured: false,
  };
}

export function normalizeDashboardRange(raw: string | undefined): DashboardTimeRange {
  if (raw === "today" || raw === "7d" || raw === "30d" || raw === "all") {
    return raw;
  }
  return "7d";
}

function formatUtcDayLabel(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatUtcMonthLabel(isoMonth: string): string {
  const [y, m] = isoMonth.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(dt);
}

function buildDayKeys(days: number, now: Date): string[] {
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dt = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - offset,
      ),
    );
    keys.push(dt.toISOString().slice(0, 10));
  }
  return keys;
}

export async function getAdminDashboardData(
  requestedRange: DashboardTimeRange = "7d",
): Promise<DashboardMetrics> {
  const range = requestedRange;

  if (!isSupabaseConfigured()) {
    return {
      range,
      classesTotal: null,
      classesActive: null,
      testimonialsTotal: null,
      testimonialsActive: null,
      leadsTotal: null,
      leadsInPeriod: null,
      leadsNew: null,
      studioTotal: null,
      studioActive: null,
      uniqueUsersInPeriod: null,
      visitorSeries: [],
      leadSeries: [],
      visitorError: "Supabase environment variables are not configured yet.",
      visitorSchemaMissing: false,
      leadsError: "Supabase environment variables are not configured yet.",
      leadsSchemaMissing: false,
      recentLeads: [],
      errors: ["Supabase environment variables are not configured yet."],
      missingTables: [],
    };
  }

  const { client } = await getAuthorizedAdminClient();
  const errors: string[] = [];
  const missingTables: string[] = [];

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);

  let rangeStartIso: string | null = null;
  let rangeStartDate: string | null = null;
  if (range === "today") {
    rangeStartDate = todayUtc;
    rangeStartIso = `${todayUtc}T00:00:00.000Z`;
  } else if (range === "7d") {
    const dt = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
    );
    rangeStartDate = dt.toISOString().slice(0, 10);
    rangeStartIso = dt.toISOString();
  } else if (range === "30d") {
    const dt = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29),
    );
    rangeStartDate = dt.toISOString().slice(0, 10);
    rangeStartIso = dt.toISOString();
  }

  // Enforce 90-day privacy retention opportunistically on dashboard reads.
  void Promise.resolve(client.rpc("purge_expired_visitor_analytics")).catch(
    () => undefined,
  );

  const visitorQuery = client
    .from("visitor_analytics")
    .select("visitor_hash, visit_date, first_seen_at")
    .order("first_seen_at", { ascending: true });

  if (rangeStartDate) {
    visitorQuery.gte("visit_date", rangeStartDate);
  }

  const [classesRes, testimonialsRes, allLeadsRes, studioRes, visitorRes] =
    await Promise.all([
      client.from("music_classes").select("id, is_active"),
      client.from("testimonials").select("id, is_active"),
      client
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false }),
      client.from("studio_items").select("id, is_active"),
      visitorQuery,
    ]);

  let classesTotal: number | null = null;
  let classesActive: number | null = null;
  if (classesRes.error) {
    if (isMissingTableError(classesRes.error)) missingTables.push("music_classes");
    else errors.push(classesRes.error.message);
  } else if (classesRes.data) {
    classesTotal = classesRes.data.length;
    classesActive = classesRes.data.filter((r) => r.is_active).length;
  }

  let testimonialsTotal: number | null = null;
  let testimonialsActive: number | null = null;
  if (testimonialsRes.error) {
    if (isMissingTableError(testimonialsRes.error))
      missingTables.push("testimonials");
    else errors.push(testimonialsRes.error.message);
  } else if (testimonialsRes.data) {
    testimonialsTotal = testimonialsRes.data.length;
    testimonialsActive = testimonialsRes.data.filter((r) => r.is_active).length;
  }

  let leadsTotal: number | null = null;
  let leadsInPeriod: number | null = null;
  let leadsNew: number | null = null;
  let leadsError: string | null = null;
  let leadsSchemaMissing = false;
  let recentLeads: LeadRow[] = [];
  let leadsInRangeRows: LeadRow[] = [];

  if (allLeadsRes.error) {
    if (isMissingTableError(allLeadsRes.error)) {
      missingTables.push("leads");
      leadsSchemaMissing = true;
      leadsError = 'Table "leads" does not exist in your Supabase project yet.';
    } else {
      leadsError = allLeadsRes.error.message;
      errors.push(allLeadsRes.error.message);
    }
  } else if (allLeadsRes.data) {
    leadsTotal = allLeadsRes.data.length;
    leadsNew = allLeadsRes.data.filter((r) => r.status === "new").length;
    recentLeads = allLeadsRes.data.slice(0, 5);

    leadsInRangeRows = rangeStartIso
      ? allLeadsRes.data.filter((row) => row.created_at >= rangeStartIso)
      : allLeadsRes.data;
    leadsInPeriod = leadsInRangeRows.length;
  }

  let studioTotal: number | null = null;
  let studioActive: number | null = null;
  if (studioRes.error) {
    if (isMissingTableError(studioRes.error)) missingTables.push("studio_items");
    else errors.push(studioRes.error.message);
  } else if (studioRes.data) {
    studioTotal = studioRes.data.length;
    studioActive = studioRes.data.filter((r) => r.is_active).length;
  }

  let uniqueUsersInPeriod: number | null = null;
  let visitorError: string | null = null;
  let visitorSchemaMissing = false;
  const visitorRows = visitorRes.data ?? [];

  if (visitorRes.error) {
    if (isMissingTableError(visitorRes.error)) {
      missingTables.push("visitor_analytics");
      visitorSchemaMissing = true;
      visitorError =
        'Table "visitor_analytics" does not exist in your Supabase project yet.';
    } else {
      visitorError = visitorRes.error.message;
      errors.push(visitorRes.error.message);
    }
  } else {
    // Count each unique hashed IP strictly once within the selected reporting period.
    const uniqueHashes = new Set<string>();
    for (const row of visitorRows) {
      if (row.visitor_hash) {
        uniqueHashes.add(row.visitor_hash);
      }
    }
    uniqueUsersInPeriod = uniqueHashes.size;
  }

  // Build synchronized time-series buckets for Visitor Activity & Leads Received
  const visitorSeries: AnalyticsBucketPoint[] = [];
  const leadSeries: AnalyticsBucketPoint[] = [];

  if (range === "today") {
    const hourVisitorSets = Array.from({ length: 24 }, () => new Set<string>());
    const hourLeadCounts = Array.from({ length: 24 }, () => 0);

    for (const row of visitorRows) {
      const hour = new Date(row.first_seen_at).getUTCHours();
      if (hour >= 0 && hour < 24 && row.visitor_hash) {
        hourVisitorSets[hour].add(row.visitor_hash);
      }
    }

    for (const lead of leadsInRangeRows) {
      const hour = new Date(lead.created_at).getUTCHours();
      if (hour >= 0 && hour < 24) {
        hourLeadCounts[hour] += 1;
      }
    }

    for (let h = 0; h < 24; h += 1) {
      const label = `${String(h).padStart(2, "0")}:00`;
      visitorSeries.push({
        key: `h-${h}`,
        label,
        value: hourVisitorSets[h].size,
      });
      leadSeries.push({
        key: `h-${h}`,
        label,
        value: hourLeadCounts[h],
      });
    }
  } else if (range === "7d" || range === "30d") {
    const dayKeys = buildDayKeys(range === "7d" ? 7 : 30, now);
    const visitorSetsByDay = new Map<string, Set<string>>();
    const leadCountsByDay = new Map<string, number>();

    for (const key of dayKeys) {
      visitorSetsByDay.set(key, new Set<string>());
      leadCountsByDay.set(key, 0);
    }

    for (const row of visitorRows) {
      const dayKey = row.visit_date.slice(0, 10);
      visitorSetsByDay.get(dayKey)?.add(row.visitor_hash);
    }

    for (const lead of leadsInRangeRows) {
      const dayKey = lead.created_at.slice(0, 10);
      if (leadCountsByDay.has(dayKey)) {
        leadCountsByDay.set(dayKey, (leadCountsByDay.get(dayKey) ?? 0) + 1);
      }
    }

    for (const key of dayKeys) {
      const label = formatUtcDayLabel(key);
      visitorSeries.push({
        key,
        label,
        value: visitorSetsByDay.get(key)?.size ?? 0,
      });
      leadSeries.push({
        key,
        label,
        value: leadCountsByDay.get(key) ?? 0,
      });
    }
  } else {
    // All Time: group daily up to 30 days, otherwise group by UTC month
    const allDates: string[] = [];
    for (const row of visitorRows) allDates.push(row.visit_date.slice(0, 10));
    for (const lead of leadsInRangeRows) allDates.push(lead.created_at.slice(0, 10));

    allDates.sort();
    const earliest = allDates[0] ?? todayUtc;
    const earliestMs = Date.parse(`${earliest}T00:00:00.000Z`);
    const todayMs = Date.parse(`${todayUtc}T00:00:00.000Z`);
    const spanDays = Math.max(
      1,
      Math.round((todayMs - earliestMs) / (24 * 60 * 60 * 1000)) + 1,
    );

    if (spanDays <= 30) {
      const dayKeys = buildDayKeys(Math.max(7, spanDays), now);
      const visitorSetsByDay = new Map<string, Set<string>>();
      const leadCountsByDay = new Map<string, number>();
      for (const key of dayKeys) {
        visitorSetsByDay.set(key, new Set<string>());
        leadCountsByDay.set(key, 0);
      }
      for (const row of visitorRows) {
        visitorSetsByDay.get(row.visit_date.slice(0, 10))?.add(row.visitor_hash);
      }
      for (const lead of leadsInRangeRows) {
        const k = lead.created_at.slice(0, 10);
        if (leadCountsByDay.has(k)) {
          leadCountsByDay.set(k, (leadCountsByDay.get(k) ?? 0) + 1);
        }
      }
      for (const key of dayKeys) {
        const label = formatUtcDayLabel(key);
        visitorSeries.push({
          key,
          label,
          value: visitorSetsByDay.get(key)?.size ?? 0,
        });
        leadSeries.push({
          key,
          label,
          value: leadCountsByDay.get(key) ?? 0,
        });
      }
    } else {
      const monthVisitorSets = new Map<string, Set<string>>();
      const monthLeadCounts = new Map<string, number>();
      const startDt = new Date(earliestMs);
      const cursor = new Date(
        Date.UTC(startDt.getUTCFullYear(), startDt.getUTCMonth(), 1),
      );
      const endMonth = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
      );

      while (cursor <= endMonth) {
        const mKey = cursor.toISOString().slice(0, 7);
        monthVisitorSets.set(mKey, new Set<string>());
        monthLeadCounts.set(mKey, 0);
        cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      }

      for (const row of visitorRows) {
        const mKey = row.visit_date.slice(0, 7);
        monthVisitorSets.get(mKey)?.add(row.visitor_hash);
      }
      for (const lead of leadsInRangeRows) {
        const mKey = lead.created_at.slice(0, 7);
        if (monthLeadCounts.has(mKey)) {
          monthLeadCounts.set(mKey, (monthLeadCounts.get(mKey) ?? 0) + 1);
        }
      }

      for (const mKey of monthVisitorSets.keys()) {
        const label = formatUtcMonthLabel(mKey);
        visitorSeries.push({
          key: mKey,
          label,
          value: monthVisitorSets.get(mKey)?.size ?? 0,
        });
        leadSeries.push({
          key: mKey,
          label,
          value: monthLeadCounts.get(mKey) ?? 0,
        });
      }
    }
  }

  return {
    range,
    classesTotal,
    classesActive,
    testimonialsTotal,
    testimonialsActive,
    leadsTotal,
    leadsInPeriod,
    leadsNew,
    studioTotal,
    studioActive,
    uniqueUsersInPeriod,
    visitorSeries: visitorError ? [] : visitorSeries,
    leadSeries: leadsError ? [] : leadSeries,
    visitorError,
    visitorSchemaMissing,
    leadsError,
    leadsSchemaMissing,
    recentLeads,
    errors,
    missingTables,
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
    name: string;
    phone: string;
    email: string;
    instrument: string;
    preferred: string;
    location: string;
    status: string;
    created_at: string;
  },
): LeadRow {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    instrument: row.instrument,
    preferred: row.preferred,
    location: row.location,
    message: row.message ?? null,
    source: row.source ?? "contact_section",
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
    heroEyebrow: "STUDIO & ONLINE · MUSIC CONSERVATORY",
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
