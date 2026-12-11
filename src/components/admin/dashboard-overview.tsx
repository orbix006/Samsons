"use client";

import { useState, useTransition } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Eye,
  Inbox,
  Mail,
  Phone,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AnalyticsChart,
  EmptyState,
  ErrorBanner,
  StatCard,
  StatCardSkeleton,
  StatusBadge,
} from "@/components/admin";
import { Button } from "@/components/ui";
import { siteConfig } from "@/lib/config/site";
import type {
  DashboardMetrics,
  TrafficFilterRange,
} from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import { buildTelHref, formatDate } from "@/lib/utils/format";
import type { LeadStatus } from "@/types";

export interface DashboardOverviewProps {
  metrics: DashboardMetrics;
}

const VISITOR_RANGES: ReadonlyArray<{
  id: TrafficFilterRange;
  label: string;
}> = [
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "12m", label: "12 Months" },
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

function formatRangePeriodLabel(fromDate: string, toDate: string): string {
  if (fromDate === toDate) {
    return formatDate(`${fromDate}T00:00:00Z`);
  }
  return `${formatDate(`${fromDate}T00:00:00Z`)} – ${formatDate(`${toDate}T00:00:00Z`)}`;
}

function formatUpdatedTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DashboardOverview({ metrics }: DashboardOverviewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<"traffic" | "refresh" | null>(
    null,
  );

  const hasErrors = metrics.errors.length > 0;

  const handleSelectRange = (range: TrafficFilterRange) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("trafficRange", range);
    next.delete("range");
    setPendingAction("traffic");
    startTransition(() => {
      const qs = next.toString();
      router.push(qs ? `${siteConfig.routes.admin}?${qs}` : siteConfig.routes.admin, {
        scroll: false,
      });
    });
  };

  const handleManualRefresh = () => {
    setPendingAction("refresh");
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className="space-y-7">
      {hasErrors ? (
        <ErrorBanner
          title="Connection Issue"
          message="Unable to connect to the database right now. Please try again."
          onRetry={handleManualRefresh}
        />
      ) : null}

      {/* 1. Overview KPI Summary Cards */}
      <section aria-label="Dashboard overview summary cards">
        {isPending && pendingAction === "refresh" ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Events"
              value={metrics.activeEventsTotal}
              sublabel="Published events in Event Booking"
              icon={CalendarDays}
            />

            <StatCard
              label="Total Leads"
              value={metrics.leadsTotal}
              trendPct={metrics.leadsChangePct}
              sublabel={
                metrics.leadsNew !== null
                  ? `Form & Link leads · ${metrics.leadsNew} awaiting review`
                  : "Combined Form & Link leads"
              }
              icon={Inbox}
              href={siteConfig.routes.adminLeads}
            />

            <StatCard
              label="Total Visitors"
              value={metrics.totalVisitors}
              trendPct={metrics.visitorsChangePct}
              sublabel="Unique website visitors"
              icon={Eye}
            />

            <StatCard
              label="Registered Users"
              value={metrics.registeredUsersTotal}
              trendPct={metrics.usersChangePct}
              sublabel="Verified registered user accounts"
              icon={Users}
            />
          </div>
        )}
      </section>

      {/* 2. Interactive Visitor Analytics Graph */}
      <section aria-label="Website visitor analytics">
        <AnalyticsChart
          title="Unique Website Visitors Over Time"
          subtitle={`Unique public visitors (${formatRangePeriodLabel(metrics.trafficFilter.fromDate, metrics.trafficFilter.toDate)})`}
          series={metrics.trafficSeries}
          variant="line"
          accentTone="navy"
          totalValue={metrics.trafficTotalInPeriod}
          totalLabel="Unique Visitors"
          metricUnit="visitors"
          emptyMessage="No website traffic data available yet."
          errorMessage={metrics.visitorError}
          onRetry={handleManualRefresh}
          isLoading={isPending && pendingAction === "traffic"}
          filterBar={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Visitor chart time range"
                className="flex flex-wrap items-center gap-1.5"
              >
                {VISITOR_RANGES.map((opt) => {
                  const selected = metrics.trafficFilter.range === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isPending}
                      aria-pressed={selected}
                      onClick={() => handleSelectRange(opt.id)}
                      className={cn(
                        "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-55",
                        selected
                          ? "bg-navy text-cream shadow-soft"
                          : "border border-sand bg-cream text-deep-navy hover:bg-beige",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
                  <span>
                    Updated {formatUpdatedTimestamp(metrics.lastUpdatedIso)}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  isLoading={isPending && pendingAction === "refresh"}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={handleManualRefresh}
                >
                  Refresh
                </Button>
              </div>
            </div>
          }
        />
      </section>

      {/* 3. Business Enquiry & Registration Graphs (Clean, Filter-Free) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section aria-label="Business Enquiry Analytics">
          <AnalyticsChart
            title="Service Enquiries This Month"
            subtitle={`Enquiries received (${formatRangePeriodLabel(metrics.enquiryFilter.fromDate, metrics.enquiryFilter.toDate)})`}
            series={metrics.serviceEnquirySeries}
            variant="bar"
            accentTone="tan"
            totalValue={metrics.serviceEnquiriesInPeriod}
            totalLabel="Service Enquiries"
            metricUnit="enquiries"
            emptyMessage="No service enquiries received this month."
            errorMessage={metrics.leadsError}
            onRetry={handleManualRefresh}
            isLoading={isPending && pendingAction === "refresh"}
          />
        </section>

        <section aria-label="User Registration Analytics">
          <AnalyticsChart
            title="Registered Visitors This Month"
            subtitle={`New verified accounts (${formatRangePeriodLabel(metrics.registrationFilter.fromDate, metrics.registrationFilter.toDate)})`}
            series={metrics.registrationSeries}
            variant="line"
            accentTone="navy"
            totalValue={metrics.registrationsInPeriod}
            totalLabel="New Registrations"
            metricUnit="registrations"
            emptyMessage="No new registrations this month."
            errorMessage={metrics.registrationError}
            onRetry={handleManualRefresh}
            isLoading={isPending && pendingAction === "refresh"}
          />
        </section>
      </div>

      {/* 4. New Leads */}
      <section
        aria-labelledby="new-leads-heading"
        className="surface-card space-y-5 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="new-leads-heading"
              className="font-serif text-2xl font-semibold text-deep-navy"
            >
              New Leads
            </h2>
            <p className="text-xs text-muted">
              Latest incoming enquiries from website forms and tracked links.
            </p>
          </div>
          <Link
            href={siteConfig.routes.adminLeads}
            className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-beige/65 px-3.5 py-1.5 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige"
          >
            <span>View All</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
          </Link>
        </div>

        {metrics.leadsError ? (
          <ErrorBanner
            title="Unable to Load New Leads"
            message={metrics.leadsError}
            onRetry={handleManualRefresh}
          />
        ) : metrics.recentLeads.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No new leads yet"
            description="Newly submitted website enquiries and tracked booking clicks will appear here."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sand text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                    <th className="py-2.5 pr-4">Lead Name</th>
                    <th className="py-2.5 pr-4">Contact Number</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Enquiry Type</th>
                    <th className="py-2.5 pr-4">Submission Date</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {metrics.recentLeads.map((lead) => {
                    const telHref = lead.phone ? buildTelHref(lead.phone) : null;
                    const enquiryType =
                      lead.event_type ||
                      lead.event_name ||
                      lead.instrument ||
                      (lead.lead_source === "link"
                        ? "Booking Link"
                        : "General Enquiry");

                    return (
                      <tr key={lead.id} className="hover:bg-beige/35">
                        <td className="py-3 pr-4 font-medium text-deep-navy whitespace-nowrap">
                          {lead.name || "Not Provided"}
                        </td>
                        <td className="py-3 pr-4 text-xs whitespace-nowrap">
                          {telHref && lead.phone ? (
                            <a
                              href={telHref}
                              className="font-medium text-deep-navy underline-offset-2 hover:text-brown hover:underline"
                            >
                              {lead.phone}
                            </a>
                          ) : (
                            <span className="text-muted">Not Provided</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-deep-navy">
                          {lead.email ? (
                            <a
                              href={`mailto:${lead.email}`}
                              className="break-all underline-offset-2 hover:text-brown hover:underline"
                            >
                              {lead.email}
                            </a>
                          ) : (
                            <span className="text-muted">Not Provided</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-deep-navy whitespace-nowrap">
                          {enquiryType}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted whitespace-nowrap">
                          {formatDate(lead.created_at)}
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <StatusBadge tone={normalizeLeadBadge(lead.status)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {metrics.recentLeads.map((lead) => {
                const telHref = lead.phone ? buildTelHref(lead.phone) : null;
                const enquiryType =
                  lead.event_type ||
                  lead.event_name ||
                  lead.instrument ||
                  (lead.lead_source === "link"
                    ? "Booking Link"
                    : "General Enquiry");

                return (
                  <div
                    key={lead.id}
                    className="space-y-2 rounded-[12px] border border-sand bg-beige/35 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-deep-navy">
                        {lead.name || "Not Provided"}
                      </p>
                      <StatusBadge tone={normalizeLeadBadge(lead.status)} />
                    </div>

                    <div className="space-y-1 text-muted">
                      <p className="flex items-center gap-1.5">
                        <Phone
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-brown"
                        />
                        {telHref && lead.phone ? (
                          <a
                            href={telHref}
                            className="font-medium text-deep-navy hover:underline"
                          >
                            {lead.phone}
                          </a>
                        ) : (
                          <span>Not Provided</span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 break-all">
                        <Mail
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-brown"
                        />
                        {lead.email ? (
                          <a
                            href={`mailto:${lead.email}`}
                            className="text-deep-navy hover:underline"
                          >
                            {lead.email}
                          </a>
                        ) : (
                          <span>Not Provided</span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-sand/60 pt-2 text-[11px] text-brown">
                      <span className="font-medium">{enquiryType}</span>
                      <span className="text-muted">
                        {formatDate(lead.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
