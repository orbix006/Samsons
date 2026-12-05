"use client";

import { useTransition } from "react";
import {
  ArrowRight,
  Building2,
  CalendarRange,
  FileText,
  Inbox,
  MapPin,
  Music2,
  Quote,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AdminPageHeader,
  AnalyticsChart,
  AnalyticsChartSkeleton,
  EmptyState,
  ErrorBanner,
  StatCard,
  StatCardSkeleton,
  StatusBadge,
} from "@/components/admin";
import { VISITOR_RETENTION_DAYS } from "@/constants";
import { siteConfig } from "@/lib/config/site";
import type {
  DashboardMetrics,
  DashboardTimeRange,
  IntegrationStatusItem,
} from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import type { LeadStatus } from "@/types";

export interface DashboardOverviewProps {
  adminName: string;
  metrics: DashboardMetrics;
  integrations: IntegrationStatusItem[];
}

const TIME_RANGES: ReadonlyArray<{
  id: DashboardTimeRange;
  label: string;
}> = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "all", label: "All time" },
] as const;

function normalizeLeadBadge(status: string): LeadStatus {
  if (status === "enrolled") return "converted";
  if (status === "archived") return "closed";
  if (
    status === "new" ||
    status === "contacted" ||
    status === "interested" ||
    status === "trial_scheduled" ||
    status === "converted" ||
    status === "not_interested" ||
    status === "closed"
  ) {
    return status;
  }
  return "new";
}

function getRangeSubtitle(range: DashboardTimeRange): string {
  switch (range) {
    case "today":
      return "Today (UTC)";
    case "7d":
      return "Last 7 days";
    case "30d":
      return "Last 30 days";
    case "all":
      return "All recorded time";
  }
}

const QUICK_ROUTES = [
  {
    title: "Manage Classes",
    description: "Add instruments, edit descriptions, and toggle visibility.",
    href: siteConfig.routes.adminClasses,
    icon: Music2,
  },
  {
    title: "Manage Testimonials",
    description: "Curate student and parent voices on the homepage.",
    href: siteConfig.routes.adminTestimonials,
    icon: Quote,
  },
  {
    title: "Website Content",
    description: "Update studio spaces, hero copy, and story timeline.",
    href: siteConfig.routes.adminContent,
    icon: FileText,
  },
  {
    title: "Contact Information",
    description: "Configure WhatsApp, phone, email, address, and map links.",
    href: siteConfig.routes.adminContact,
    icon: MapPin,
  },
] as const;

export function DashboardOverview({
  adminName,
  metrics,
  integrations,
}: DashboardOverviewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const hasMissingSchema = metrics.missingTables.length > 0;
  const hasErrors = metrics.errors.length > 0;
  const activeRangeLabel = getRangeSubtitle(metrics.range);

  const handleRangeChange = (nextRange: DashboardTimeRange) => {
    if (nextRange === metrics.range) return;
    startTransition(() => {
      const targetUrl =
        nextRange === "7d"
          ? siteConfig.routes.admin
          : `${siteConfig.routes.admin}?range=${nextRange}`;
      router.push(targetUrl);
    });
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Overview"
        title={`Welcome, ${adminName}`}
        description="Real-time statistics calculated directly from your Supabase database across visitors, student leads, and active classes."
        actions={
          <Link
            href={siteConfig.routes.adminLeads}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-navy px-5 text-xs font-medium tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy"
          >
            <span>Open Leads Inbox</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {hasErrors ? (
        <ErrorBanner
          title="Database Query Notice"
          message={metrics.errors.join(" ")}
        />
      ) : null}

      {hasMissingSchema ? (
        <ErrorBanner
          schemaMissing
          title="Supabase Schema Setup Needed"
          message={`Missing table(s): ${metrics.missingTables.join(", ")}. Statistics display "—" until those tables exist in your Supabase project.`}
        />
      ) : null}

      {/* Core KPI Statistic Cards: Total Users, Total Leads, Total Classes */}
      <section aria-label="Key academy statistics">
        {isPending ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Total Users"
              value={metrics.uniqueUsersInPeriod}
              sublabel={`Unique visitors (${activeRangeLabel}) · IP-hashed privacy`}
              icon={Users}
            />

            <StatCard
              label="Total Leads"
              value={metrics.leadsTotal}
              sublabel={
                metrics.leadsInPeriod !== null && metrics.leadsNew !== null
                  ? `${metrics.leadsInPeriod} in ${activeRangeLabel.toLowerCase()} · ${metrics.leadsNew} awaiting follow-up`
                  : "Submitted enquiry forms in leads table"
              }
              icon={Inbox}
              href={siteConfig.routes.adminLeads}
            />

            <StatCard
              label="Total Classes"
              value={metrics.classesActive}
              sublabel={
                metrics.classesTotal !== null
                  ? `Active on website (${metrics.classesTotal} total in catalog)`
                  : "Active classes from music_classes table"
              }
              icon={Music2}
              href={siteConfig.routes.adminClasses}
            />
          </div>
        )}
      </section>

      {/* Analytics Graphs & Period Filter */}
      <section aria-labelledby="analytics-heading" className="space-y-5">
        <div className="flex flex-col gap-4 rounded-[14px] border border-sand bg-surface-elevated/85 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <CalendarRange
                aria-hidden="true"
                className="h-4 w-4 text-brown"
              />
              <h2
                id="analytics-heading"
                className="font-serif text-2xl font-semibold text-deep-navy"
              >
                Analytics
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-success/35 bg-success/10 px-2.5 py-0.5 text-[11px] font-medium text-success">
                <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                <span>
                  Hashed IP only · {VISITOR_RETENTION_DAYS}-day retention
                </span>
              </span>
            </div>
            <p className="text-xs text-muted">
              Unique visitor deduplication and enquiry volume over time. Repeated
              refreshes are excluded and raw IPs are never stored or exposed.
            </p>
          </div>

          <div
            role="group"
            aria-label="Analytics timeframe filter"
            className="flex flex-wrap items-center gap-1.5"
          >
            {TIME_RANGES.map((option) => {
              const isSelected = metrics.range === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={isPending}
                  aria-pressed={isSelected}
                  onClick={() => handleRangeChange(option.id)}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60",
                    isSelected
                      ? "bg-navy text-cream shadow-soft"
                      : "border border-sand bg-cream text-deep-navy hover:bg-beige",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {isPending ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <AnalyticsChartSkeleton />
            <AnalyticsChartSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <AnalyticsChart
              title="Visitor Activity Over Time"
              subtitle={`Unique daily visitors (${activeRangeLabel})`}
              series={metrics.visitorSeries}
              variant="area"
              accentTone="navy"
              totalValue={metrics.uniqueUsersInPeriod}
              emptyMessage="Public visits will appear once visitors browse the site."
              schemaMissing={metrics.visitorSchemaMissing}
              errorMessage={metrics.visitorError}
            />

            <AnalyticsChart
              title="Leads Received Over Time"
              subtitle={`Class enquiry submissions (${activeRangeLabel})`}
              series={metrics.leadSeries}
              variant="bar"
              accentTone="tan"
              totalValue={metrics.leadsInPeriod}
              emptyMessage="Submitted class enquiries will populate this timeline automatically."
              schemaMissing={metrics.leadsSchemaMissing}
              errorMessage={metrics.leadsError}
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Recent Leads (Latest 5 Enquiries) */}
        <section
          aria-labelledby="recent-leads-heading"
          className="surface-card lg:col-span-8 p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                id="recent-leads-heading"
                className="font-serif text-2xl font-semibold text-deep-navy"
              >
                Recent Leads
              </h2>
              <p className="text-xs text-muted">
                Latest 5 submitted enquiries showing visitor name, email,
                selected class, and submission date.
              </p>
            </div>
            <Link
              href={siteConfig.routes.adminLeads}
              className="text-xs font-medium text-brown underline-offset-4 hover:text-navy hover:underline"
            >
              View all
            </Link>
          </div>

          {metrics.recentLeads.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No enquiries recorded yet"
              description={
                metrics.missingTables.includes("leads")
                  ? "Create the `leads` table in Supabase to view recent student enquiries here."
                  : "When visitors submit a class enquiry form, their latest five enquiries appear here automatically."
              }
            />
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-sand text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                      <th className="py-2.5 pr-4">Visitor Name</th>
                      <th className="py-2.5 pr-4">Email</th>
                      <th className="py-2.5 pr-4">Selected Class</th>
                      <th className="py-2.5 pr-4">Submission Date</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {metrics.recentLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-beige/35">
                        <td className="py-3 pr-4 font-medium text-deep-navy">
                          {lead.name}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted break-all">
                          {lead.email}
                        </td>
                        <td className="py-3 pr-4 text-deep-navy">
                          {lead.instrument}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted whitespace-nowrap">
                          {formatDate(lead.created_at)}
                        </td>
                        <td className="py-3">
                          <StatusBadge tone={normalizeLeadBadge(lead.status)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack */}
              <div className="space-y-3 sm:hidden">
                {metrics.recentLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-[12px] border border-sand bg-beige/35 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-deep-navy">
                        {lead.name}
                      </p>
                      <StatusBadge tone={normalizeLeadBadge(lead.status)} />
                    </div>
                    <p className="text-muted break-all">{lead.email}</p>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-brown">
                      <span className="font-medium">{lead.instrument}</span>
                      <span className="text-muted">
                        {formatDate(lead.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* System Health & Quick Actions */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                Service Health
              </h2>
              <Link
                href={siteConfig.routes.adminSettings}
                className="inline-flex items-center gap-1 text-xs font-medium text-brown hover:text-navy"
              >
                <Settings aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Settings</span>
              </Link>
            </div>

            <ul className="space-y-2.5">
              {integrations.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-[10px] border border-sand/80 bg-beige/40 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-deep-navy">
                    {item.label}
                  </span>
                  <StatusBadge
                    tone={item.configured ? "configured" : "unconfigured"}
                    label={item.configured ? "Connected" : "Missing"}
                  />
                </li>
              ))}
            </ul>
          </div>

          <div className="surface-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                Quick Actions
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                <Building2 aria-hidden="true" className="h-3 w-3 text-brown" />
                <span>
                  {metrics.studioActive === null
                    ? "—"
                    : `${metrics.studioActive} studio spaces`}
                </span>
              </span>
            </div>

            <div className="space-y-2">
              {QUICK_ROUTES.map((route) => {
                const Icon = route.icon;
                return (
                  <Link
                    key={route.href}
                    href={route.href}
                    className="flex items-start gap-3 rounded-[10px] border border-sand/80 bg-beige/35 p-3 transition-colors hover:border-tan hover:bg-beige/75"
                  >
                    <Icon
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-brown"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-deep-navy">
                        {route.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted">
                        {route.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
