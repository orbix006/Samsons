import type { PostgrestError } from "@supabase/supabase-js";
import { connection } from "next/server";
import { isSupabaseConfigured, requireAdmin } from "@/lib/auth/helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logServerError } from "@/lib/utils/logger";
import type { Database } from "../../../supabase/types/database.types";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/supabase/dashboard-analytics.ts must only be imported on the server.",
  );
}

type LeadTableRow = Database["public"]["Tables"]["leads"]["Row"];

export type TrafficFilterRange = "7d" | "30d" | "90d" | "12m";

export type MonthChartRange =
  | "this_month"
  | "last_month"
  | "30d"
  | "custom";

export type DashboardTimeRange = TrafficFilterRange;

export interface AnalyticsFilterSelection<T extends string> {
  range: T;
  fromDate: string;
  toDate: string;
}

export interface AdminDashboardQueryInput {
  trafficRange?: string;
  tFrom?: string;
  tTo?: string;
  enquiryRange?: string;
  eFrom?: string;
  eTo?: string;
  regRange?: string;
  rFrom?: string;
  rTo?: string;
}

export interface AnalyticsBucketPoint {
  key: string;
  label: string;
  value: number;
}

export interface InstrumentDistributionPoint {
  instrument: string;
  count: number;
  sharePct: number;
}

export interface DashboardMetrics {
  activeEventsTotal: number | null;
  leadsTotal: number | null;
  leadsThisMonth: number | null;
  leadsChangePct: number | null;
  leadsNew: number | null;
  totalVisitors: number | null;
  visitorsThisMonth: number | null;
  visitorsChangePct: number | null;
  registeredUsersTotal: number | null;
  usersThisMonth: number | null;
  usersChangePct: number | null;
  studioActive: number | null;
  trafficFilter: AnalyticsFilterSelection<TrafficFilterRange>;
  trafficSeries: AnalyticsBucketPoint[];
  trafficTotalInPeriod: number | null;
  enquiryFilter: AnalyticsFilterSelection<MonthChartRange>;
  serviceEnquirySeries: AnalyticsBucketPoint[];
  serviceEnquiriesInPeriod: number | null;
  registrationFilter: AnalyticsFilterSelection<MonthChartRange>;
  registrationSeries: AnalyticsBucketPoint[];
  registrationsInPeriod: number | null;
  visitorError: string | null;
  visitorSchemaMissing: boolean;
  leadsError: string | null;
  leadsSchemaMissing: boolean;
  registrationError: string | null;
  registrationSchemaMissing: boolean;
  recentLeads: LeadTableRow[];
  lastUpdatedIso: string;
  errors: string[];
  missingTables: string[];
}

function isMissingTable(error: PostgrestError | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message.toLowerCase().includes("does not exist") ||
    error.message.toLowerCase().includes("could not find the table")
  );
}

function normalizeRecentLeadRow(row: LeadTableRow): LeadTableRow {
  const inferredLeadSource =
    row.lead_source === "link" || row.source === "link_capture"
      ? "link"
      : "form";
  return {
    ...row,
    name: row.name?.trim() || null,
    phone: row.phone?.trim() || null,
    instrument: row.instrument?.trim() || null,
    preferred: row.preferred?.trim() || null,
    location: row.location?.trim() || null,
    lead_source: inferredLeadSource,
    event_type:
      row.event_type?.trim() ||
      (inferredLeadSource === "form" ? row.instrument?.trim() || null : null),
    event_name: row.event_name?.trim() || null,
    event_date: row.event_date?.trim() || null,
    destination_url: row.destination_url?.trim() || null,
  };
}

function sanitizeIsoDateParam(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === trimmed ? trimmed : null;
}

export function normalizeTrafficRange(
  raw: string | undefined,
): TrafficFilterRange {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "12m") {
    return raw;
  }
  return "30d";
}

export function normalizeMonthChartRange(
  raw: string | undefined,
): MonthChartRange {
  if (
    raw === "this_month" ||
    raw === "last_month" ||
    raw === "30d" ||
    raw === "custom"
  ) {
    return raw;
  }
  return "this_month";
}

function addUtcDays(isoDay: string, deltaDays: number): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function getMonthBounds(
  now: Date,
  monthOffset = 0,
): { start: string; end: string } {
  const startDt = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthOffset, 1),
  );
  const endDt =
    monthOffset === 0
      ? now
      : new Date(
          Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth() + monthOffset + 1,
            0,
          ),
        );
  return {
    start: startDt.toISOString().slice(0, 10),
    end: endDt.toISOString().slice(0, 10),
  };
}

function resolveTrafficWindow(
  range: TrafficFilterRange,
  now: Date,
): AnalyticsFilterSelection<TrafficFilterRange> {
  const todayUtc = now.toISOString().slice(0, 10);

  if (range === "7d") {
    return { range, fromDate: addUtcDays(todayUtc, -6), toDate: todayUtc };
  }
  if (range === "90d") {
    return { range, fromDate: addUtcDays(todayUtc, -89), toDate: todayUtc };
  }
  if (range === "12m") {
    const startDt = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
    );
    return {
      range,
      fromDate: startDt.toISOString().slice(0, 10),
      toDate: todayUtc,
    };
  }
  return { range: "30d", fromDate: addUtcDays(todayUtc, -29), toDate: todayUtc };
}

function enumerateUtcMonths(now: Date, monthCount = 12): string[] {
  const months: string[] = [];
  for (let offset = -(monthCount - 1); offset <= 0; offset += 1) {
    const dt = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1),
    );
    months.push(dt.toISOString().slice(0, 7));
  }
  return months;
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

function resolveFilterSelection<T extends MonthChartRange>(
  range: T,
  rawFrom: string | undefined,
  rawTo: string | undefined,
  now: Date,
): AnalyticsFilterSelection<T> {
  const todayUtc = now.toISOString().slice(0, 10);

  if (range === "30d") {
    return { range, fromDate: addUtcDays(todayUtc, -29), toDate: todayUtc };
  }
  if (range === "last_month") {
    const prev = getMonthBounds(now, -1);
    return { range, fromDate: prev.start, toDate: prev.end };
  }
  if (range === "custom") {
    const f = sanitizeIsoDateParam(rawFrom);
    const t = sanitizeIsoDateParam(rawTo);
    if (f && t) {
      const fromDate = f <= t ? f : t;
      const toDate = f <= t ? t : f;
      const minClamped = addUtcDays(toDate, -180);
      return {
        range,
        fromDate: fromDate < minClamped ? minClamped : fromDate,
        toDate,
      };
    }
  }

  const current = getMonthBounds(now, 0);
  return { range, fromDate: current.start, toDate: current.end };
}

function enumerateUtcDays(fromDate: string, toDate: string): string[] {
  const days: string[] = [];
  let cursor = fromDate;
  for (let i = 0; i < 185; i += 1) {
    days.push(cursor);
    if (cursor >= toDate) break;
    cursor = addUtcDays(cursor, 1);
  }
  return days;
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

function computeGrowthPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function mapRpcSeries(raw: unknown): AnalyticsBucketPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (entry): entry is { day: string; count: number } =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof (entry as { day?: unknown }).day === "string",
    )
    .map((entry) => ({
      key: entry.day,
      label: formatUtcDayLabel(entry.day),
      value: Number(entry.count) || 0,
    }));
}

export async function getAdminDashboardData(
  query: AdminDashboardQueryInput = {},
): Promise<DashboardMetrics> {
  await connection();
  const now = new Date();
  const trafficFilter = resolveTrafficWindow(
    normalizeTrafficRange(query.trafficRange),
    now,
  );
  const enquiryFilter = resolveFilterSelection(
    normalizeMonthChartRange(query.enquiryRange),
    query.eFrom,
    query.eTo,
    now,
  );
  const registrationFilter = resolveFilterSelection(
    normalizeMonthChartRange(query.regRange),
    query.rFrom,
    query.rTo,
    now,
  );

  if (!isSupabaseConfigured()) {
    return {
      activeEventsTotal: null,
      leadsTotal: null,
      leadsThisMonth: null,
      leadsChangePct: null,
      leadsNew: null,
      totalVisitors: null,
      visitorsThisMonth: null,
      visitorsChangePct: null,
      registeredUsersTotal: null,
      usersThisMonth: null,
      usersChangePct: null,
      studioActive: null,
      trafficFilter,
      trafficSeries: [],
      trafficTotalInPeriod: null,
      enquiryFilter,
      serviceEnquirySeries: [],
      serviceEnquiriesInPeriod: null,
      registrationFilter,
      registrationSeries: [],
      registrationsInPeriod: null,
      visitorError: "Unable to connect to the database. Please try again.",
      visitorSchemaMissing: false,
      leadsError: "Unable to connect to the database. Please try again.",
      leadsSchemaMissing: false,
      registrationError: "Unable to connect to the database. Please try again.",
      registrationSchemaMissing: false,
      recentLeads: [],
      lastUpdatedIso: now.toISOString(),
      errors: ["Unable to connect to the database. Please try again."],
      missingTables: [],
    };
  }

  await requireAdmin();
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const client = hasServiceRole ? createAdminClient() : await createClient();

  const errors: string[] = [];

  void Promise.resolve(client.rpc("purge_expired_visitor_analytics")).catch(
    () => undefined,
  );

  const shouldUseRpcSummary = trafficFilter.range !== "12m";

  const [rpcRes, recentLeadsRes, newLeadsCountRes] = await Promise.all([
    shouldUseRpcSummary
      ? client.rpc("get_dashboard_analytics_summary", {
          p_traffic_start: trafficFilter.fromDate,
          p_traffic_end: trafficFilter.toDate,
          p_enquiry_start: enquiryFilter.fromDate,
          p_enquiry_end: enquiryFilter.toDate,
          p_reg_start: registrationFilter.fromDate,
          p_reg_end: registrationFilter.toDate,
        })
      : Promise.resolve({ data: null, error: { message: "bypass_for_12m" } }),
    client
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    client
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
  ]);

  const recentLeads = recentLeadsRes.error
    ? []
    : (recentLeadsRes.data ?? []).map(normalizeRecentLeadRow);
  const leadsNew = newLeadsCountRes.error
    ? null
    : (newLeadsCountRes.count ?? 0);

  if (
    shouldUseRpcSummary &&
    !rpcRes.error &&
    rpcRes.data &&
    typeof rpcRes.data === "object"
  ) {
    const payload = rpcRes.data as Record<string, unknown>;
    const trafficSeries = mapRpcSeries(payload.traffic_series);
    const serviceEnquirySeries = mapRpcSeries(payload.enquiry_series);
    const registrationSeries = mapRpcSeries(payload.registration_series);

    const activeEventsTotal = Number(payload.active_events) || 0;
    const leadsTotal = Number(payload.total_leads) || 0;
    const leadsThisMonth = Number(payload.leads_this_month) || 0;
    const leadsPrevMonth = Number(payload.leads_prev_month) || 0;
    const totalVisitors = Number(payload.total_visitors) || 0;
    const visitorsThisMonth = Number(payload.visitors_this_month) || 0;
    const visitorsPrevMonth = Number(payload.visitors_prev_month) || 0;
    const registeredUsersTotal = Number(payload.total_users) || 0;
    const usersThisMonth = Number(payload.users_this_month) || 0;
    const usersPrevMonth = Number(payload.users_prev_month) || 0;

    return {
      activeEventsTotal,
      leadsTotal,
      leadsThisMonth,
      leadsChangePct: computeGrowthPct(leadsThisMonth, leadsPrevMonth),
      leadsNew,
      totalVisitors,
      visitorsThisMonth,
      visitorsChangePct: computeGrowthPct(visitorsThisMonth, visitorsPrevMonth),
      registeredUsersTotal,
      usersThisMonth,
      usersChangePct: computeGrowthPct(usersThisMonth, usersPrevMonth),
      studioActive: activeEventsTotal,
      trafficFilter,
      trafficSeries,
      trafficTotalInPeriod: trafficSeries.reduce((s, pt) => s + pt.value, 0),
      enquiryFilter,
      serviceEnquirySeries,
      serviceEnquiriesInPeriod: serviceEnquirySeries.reduce(
        (s, pt) => s + pt.value,
        0,
      ),
      registrationFilter,
      registrationSeries,
      registrationsInPeriod: registrationSeries.reduce(
        (s, pt) => s + pt.value,
        0,
      ),
      visitorError: null,
      visitorSchemaMissing: false,
      leadsError: null,
      leadsSchemaMissing: false,
      registrationError: null,
      registrationSchemaMissing: false,
      recentLeads,
      lastUpdatedIso: new Date().toISOString(),
      errors: [],
      missingTables: [],
    };
  }

  // Fallback bounded non-PII queries before migration 017 is executed
  const currentMonth = getMonthBounds(now, 0);
  const prevMonth = getMonthBounds(now, -1);
  const minEnquiryStart =
    enquiryFilter.fromDate < prevMonth.start
      ? enquiryFilter.fromDate
      : prevMonth.start;
  const minRegStart =
    registrationFilter.fromDate < prevMonth.start
      ? registrationFilter.fromDate
      : prevMonth.start;
  const minTrafficStart =
    trafficFilter.fromDate < prevMonth.start
      ? trafficFilter.fromDate
      : prevMonth.start;

  const [
    eventsCountRes,
    leadsCountRes,
    leadsSliceRes,
    visitorsAllRes,
    usersCountRes,
    usersSliceRes,
  ] = await Promise.all([
    client
      .from("studio_items")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    client.from("leads").select("id", { count: "exact", head: true }),
    client
      .from("leads")
      .select("created_at, lead_source")
      .gte("created_at", `${minEnquiryStart}T00:00:00.000Z`),
    client
      .from("visitor_analytics")
      .select("visitor_hash, visit_date")
      .gte("visit_date", addUtcDays(minTrafficStart, -60)),
    client.from("profiles").select("id", { count: "exact", head: true }),
    client
      .from("profiles")
      .select("id, created_at")
      .gte("created_at", `${minRegStart}T00:00:00.000Z`),
  ]);

  let activeEventsTotal: number | null = null;
  if (eventsCountRes.error) {
    if (isMissingTable(eventsCountRes.error)) {
      activeEventsTotal = 0;
    } else {
      logServerError("admin.dashboard.events_count", eventsCountRes.error);
      errors.push("Unable to load analytics. Please try again.");
    }
  } else {
    activeEventsTotal = eventsCountRes.count ?? 0;
  }

  let leadsTotal: number | null = null;
  let leadsThisMonth: number | null = null;
  let leadsChangePct: number | null = null;
  let leadsError: string | null = null;
  let serviceEnquirySeries: AnalyticsBucketPoint[] = [];
  let serviceEnquiriesInPeriod: number | null = null;

  if (leadsCountRes.error || leadsSliceRes.error) {
    const err = leadsCountRes.error ?? leadsSliceRes.error;
    if (isMissingTable(err)) {
      leadsTotal = 0;
      leadsThisMonth = 0;
      serviceEnquirySeries = [];
      serviceEnquiriesInPeriod = 0;
    } else {
      logServerError("admin.dashboard.leads_fallback", err);
      leadsError = "Unable to load enquiry analytics. Please try again.";
      errors.push("Unable to load analytics. Please try again.");
    }
  } else {
    leadsTotal = leadsCountRes.count ?? 0;
    const rows = leadsSliceRes.data ?? [];
    const curMonthCount = rows.filter(
      (r) => r.created_at.slice(0, 10) >= currentMonth.start,
    ).length;
    const prevMonthCount = rows.filter((r) => {
      const d = r.created_at.slice(0, 10);
      return d >= prevMonth.start && d <= prevMonth.end;
    }).length;
    leadsThisMonth = curMonthCount;
    leadsChangePct = computeGrowthPct(curMonthCount, prevMonthCount);

    const dayCounts = new Map<string, number>();
    for (const day of enumerateUtcDays(
      enquiryFilter.fromDate,
      enquiryFilter.toDate,
    )) {
      dayCounts.set(day, 0);
    }
    for (const r of rows) {
      const isServiceForm =
        (r as { lead_source?: string | null }).lead_source !== "link";
      const d = r.created_at.slice(0, 10);
      if (isServiceForm && dayCounts.has(d)) {
        dayCounts.set(d, (dayCounts.get(d) ?? 0) + 1);
      }
    }
    serviceEnquirySeries = Array.from(dayCounts.entries()).map(([k, v]) => ({
      key: k,
      label: formatUtcDayLabel(k),
      value: v,
    }));
    serviceEnquiriesInPeriod = serviceEnquirySeries.reduce(
      (sum, p) => sum + p.value,
      0,
    );
  }

  let totalVisitors: number | null = null;
  let visitorsThisMonth: number | null = null;
  let visitorsChangePct: number | null = null;
  let visitorError: string | null = null;
  let trafficSeries: AnalyticsBucketPoint[] = [];
  let trafficTotalInPeriod: number | null = null;

  if (visitorsAllRes.error) {
    if (isMissingTableErrorHelper(visitorsAllRes.error)) {
      totalVisitors = 0;
      visitorsThisMonth = 0;
      trafficSeries = [];
      trafficTotalInPeriod = 0;
    } else {
      logServerError("admin.dashboard.visitors_fallback", visitorsAllRes.error);
      visitorError = "Unable to load visitor analytics. Please try again.";
      errors.push("Unable to load analytics. Please try again.");
    }
  } else {
    const vRows = visitorsAllRes.data ?? [];
    const allHashes = new Set<string>();
    const curMonthHashes = new Set<string>();
    const prevMonthHashes = new Set<string>();
    const periodHashes = new Set<string>();

    for (const row of vRows) {
      if (!row.visitor_hash) continue;
      allHashes.add(row.visitor_hash);
      const d = row.visit_date.slice(0, 10);
      if (d >= currentMonth.start) curMonthHashes.add(row.visitor_hash);
      if (d >= prevMonth.start && d <= prevMonth.end) {
        prevMonthHashes.add(row.visitor_hash);
      }
      if (d >= trafficFilter.fromDate && d <= trafficFilter.toDate) {
        periodHashes.add(row.visitor_hash);
      }
    }

    if (trafficFilter.range === "12m") {
      const monthHashes = new Map<string, Set<string>>();
      for (const mKey of enumerateUtcMonths(now, 12)) {
        monthHashes.set(mKey, new Set<string>());
      }
      for (const row of vRows) {
        if (!row.visitor_hash) continue;
        const d = row.visit_date.slice(0, 10);
        if (d < trafficFilter.fromDate || d > trafficFilter.toDate) continue;
        monthHashes.get(d.slice(0, 7))?.add(row.visitor_hash);
      }
      trafficSeries = Array.from(monthHashes.entries()).map(([k, set]) => ({
        key: k,
        label: formatUtcMonthLabel(k),
        value: set.size,
      }));
    } else {
      const dayHashes = new Map<string, Set<string>>();
      for (const day of enumerateUtcDays(
        trafficFilter.fromDate,
        trafficFilter.toDate,
      )) {
        dayHashes.set(day, new Set<string>());
      }
      for (const row of vRows) {
        if (!row.visitor_hash) continue;
        const d = row.visit_date.slice(0, 10);
        dayHashes.get(d)?.add(row.visitor_hash);
      }
      trafficSeries = Array.from(dayHashes.entries()).map(([k, set]) => ({
        key: k,
        label: formatUtcDayLabel(k),
        value: set.size,
      }));
    }

    totalVisitors = allHashes.size;
    visitorsThisMonth = curMonthHashes.size;
    visitorsChangePct = computeGrowthPct(
      curMonthHashes.size,
      prevMonthHashes.size,
    );
    trafficTotalInPeriod = periodHashes.size;
  }

  let registeredUsersTotal: number | null = null;
  let usersThisMonth: number | null = null;
  let usersChangePct: number | null = null;
  let registrationError: string | null = null;
  let registrationSeries: AnalyticsBucketPoint[] = [];
  let registrationsInPeriod: number | null = null;

  if (usersCountRes.error || usersSliceRes.error) {
    const err = usersCountRes.error ?? usersSliceRes.error;
    if (isMissingTable(err)) {
      registeredUsersTotal = 0;
      usersThisMonth = 0;
      registrationSeries = [];
      registrationsInPeriod = 0;
    } else {
      logServerError("admin.dashboard.profiles_fallback", err);
      registrationError =
        "Unable to load registration analytics. Please try again.";
      errors.push("Unable to load analytics. Please try again.");
    }
  } else {
    registeredUsersTotal = usersCountRes.count ?? 0;
    const uRows = usersSliceRes.data ?? [];
    const curMonthIds = new Set<string>();
    const prevMonthIds = new Set<string>();
    const dayIds = new Map<string, Set<string>>();

    for (const day of enumerateUtcDays(
      registrationFilter.fromDate,
      registrationFilter.toDate,
    )) {
      dayIds.set(day, new Set<string>());
    }
    for (const u of uRows) {
      const d = u.created_at.slice(0, 10);
      if (d >= currentMonth.start) curMonthIds.add(u.id);
      if (d >= prevMonth.start && d <= prevMonth.end) prevMonthIds.add(u.id);
      dayIds.get(d)?.add(u.id);
    }

    usersThisMonth = curMonthIds.size;
    usersChangePct = computeGrowthPct(curMonthIds.size, prevMonthIds.size);
    registrationSeries = Array.from(dayIds.entries()).map(([k, set]) => ({
      key: k,
      label: formatUtcDayLabel(k),
      value: set.size,
    }));
    registrationsInPeriod = registrationSeries.reduce(
      (sum, p) => sum + p.value,
      0,
    );
  }

  return {
    activeEventsTotal,
    leadsTotal,
    leadsThisMonth,
    leadsChangePct,
    leadsNew,
    totalVisitors,
    visitorsThisMonth,
    visitorsChangePct,
    registeredUsersTotal,
    usersThisMonth,
    usersChangePct,
    studioActive: activeEventsTotal,
    trafficFilter,
    trafficSeries: visitorError ? [] : trafficSeries,
    trafficTotalInPeriod: visitorError ? null : trafficTotalInPeriod,
    enquiryFilter,
    serviceEnquirySeries: leadsError ? [] : serviceEnquirySeries,
    serviceEnquiriesInPeriod: leadsError ? null : serviceEnquiriesInPeriod,
    registrationFilter,
    registrationSeries: registrationError ? [] : registrationSeries,
    registrationsInPeriod: registrationError ? null : registrationsInPeriod,
    visitorError,
    visitorSchemaMissing: false,
    leadsError,
    leadsSchemaMissing: false,
    registrationError,
    registrationSchemaMissing: false,
    recentLeads,
    lastUpdatedIso: new Date().toISOString(),
    errors: Array.from(new Set(errors)),
    missingTables: [],
  };
}

function isMissingTableErrorHelper(err: PostgrestError | null): boolean {
  return isMissingTable(err);
}
