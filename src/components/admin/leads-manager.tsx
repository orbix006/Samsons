"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Inbox,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminPageHeader,
  AdminSidePanel,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  StatCard,
  StatusBadge,
} from "@/components/admin";
import { Button, Input } from "@/components/ui";
import { LEAD_STATUSES } from "@/constants";
import { deleteLeadAction, updateLeadAction } from "@/lib/admin/actions";
import type { LeadRow } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import {
  buildTelHref,
  buildWhatsAppUrl,
  formatDate,
  sanitizeHttpUrl,
} from "@/lib/utils/format";
import type { LeadStatus } from "@/types";

export interface LeadsManagerProps {
  initialLeads: LeadRow[];
  classNames: string[];
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

type LeadSourceCategory = "form" | "link";
type DatePreset = "all" | "today" | "7d" | "30d" | "custom";
type SortOption = "newest" | "oldest" | "alpha";

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  trial_scheduled: "Trial Class Scheduled",
  converted: "Converted",
  not_interested: "Not Interested",
  closed: "Closed",
};

interface EditLeadFields {
  name: string;
  phone: string;
  email: string;
  event_type: string;
  event_name: string;
  event_date: string;
  instrument: string;
  preferred: "offline" | "online";
  location: string;
  message: string;
}

function normalizeStatus(status: string): LeadStatus {
  if (status === "enrolled") return "converted";
  if (status === "archived") return "closed";
  return LEAD_STATUSES.includes(status as LeadStatus)
    ? (status as LeadStatus)
    : "new";
}

function resolveLeadSource(lead: LeadRow): LeadSourceCategory {
  if (lead.lead_source === "link" || lead.source === "link_capture") {
    return "link";
  }
  return "form";
}

function resolveFormOriginLabel(lead: LeadRow): string {
  if (resolveLeadSource(lead) === "link") return "Booking Link";
  if (lead.source === "popup") return "Popup Form";
  if (lead.source === "event_inquiry") return "Event Inquiry Form";
  return "Contact Us Form";
}

function escapeCsvCell(value: string | null | undefined): string {
  let text = value ?? "";
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return formatDate(iso);
  }
}

function formatEventDate(rawDate: string | null | undefined): string {
  if (!rawDate?.trim()) return "Not Provided";
  try {
    const dt = new Date(`${rawDate.trim()}T00:00:00Z`);
    if (Number.isNaN(dt.getTime())) return rawDate.trim();
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return rawDate.trim();
  }
}

function displayOrNotProvided(val: string | null | undefined): string {
  const trimmed = val?.trim();
  return trimmed ? trimmed : "Not Provided";
}

function buildLeadWhatsAppUrl(lead: LeadRow): string | null {
  if (!lead.phone?.trim()) return null;
  const digits = lead.phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalizedPhone =
    digits.length === 10 && /^[6-9]/.test(digits) ? `91${digits}` : digits;
  const subject =
    lead.event_name?.trim() ||
    lead.event_type?.trim() ||
    lead.instrument?.trim() ||
    "your enquiry";
  const greetingName = lead.name?.trim() || "there";
  return buildWhatsAppUrl(
    normalizedPhone,
    `Hi ${greetingName}, thank you for contacting Samson Music Academy regarding ${subject}.`,
  );
}

function LeadSourceBadge({ source }: { source: LeadSourceCategory }) {
  if (source === "link") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-tan/55 bg-tan/15 px-2.5 py-0.5 text-[11px] font-semibold text-brown">
        <Link2 aria-hidden="true" className="h-3 w-3" />
        <span>Link</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-navy/25 bg-navy/10 px-2.5 py-0.5 text-[11px] font-semibold text-navy">
      <FileText aria-hidden="true" className="h-3 w-3" />
      <span>Form</span>
    </span>
  );
}

export function LeadsManager({
  initialLeads,
  classNames,
  initialError,
  schemaMissing,
  unconfigured,
}: LeadsManagerProps) {
  const router = useRouter();

  const [sourceFilter, setSourceFilter] = useState<"all" | LeadSourceCategory>(
    "all",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null);
  const [editStatus, setEditStatus] = useState<LeadStatus>("new");
  const [editNotes, setEditNotes] = useState("");
  const [isEditingFields, setIsEditingFields] = useState(false);
  const [editFields, setEditFields] = useState<EditLeadFields>({
    name: "",
    phone: "",
    email: "",
    event_type: "",
    event_name: "",
    event_date: "",
    instrument: "",
    preferred: "offline",
    location: "",
    message: "",
  });

  const [deleteTarget, setDeleteTarget] = useState<LeadRow | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [sidePanelError, setSidePanelError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const stats = useMemo(() => {
    let formCount = 0;
    let linkCount = 0;
    let newCount = 0;
    let convertedCount = 0;

    for (const lead of initialLeads) {
      if (resolveLeadSource(lead) === "link") linkCount += 1;
      else formCount += 1;

      const s = normalizeStatus(lead.status);
      if (s === "new") newCount += 1;
      else if (s === "converted") convertedCount += 1;
    }

    return {
      total: initialLeads.length,
      formCount,
      linkCount,
      newCount,
      convertedCount,
    };
  }, [initialLeads]);

  const filteredLeads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const thirtyDaysAgo = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const matched = initialLeads.filter((lead) => {
      const leadSource = resolveLeadSource(lead);
      if (sourceFilter !== "all" && leadSource !== sourceFilter) return false;

      const normalized = normalizeStatus(lead.status);
      if (statusFilter !== "all" && normalized !== statusFilter) return false;

      const leadDay = lead.created_at.slice(0, 10);
      if (datePreset === "today" && leadDay !== todayStr) return false;
      if (datePreset === "7d" && leadDay < sevenDaysAgo) return false;
      if (datePreset === "30d" && leadDay < thirtyDaysAgo) return false;
      if (datePreset === "custom") {
        if (fromDate && leadDay < fromDate) return false;
        if (toDate && leadDay > toDate) return false;
      }

      if (!query) return true;
      const nameStr = (lead.name ?? "").toLowerCase();
      const emailStr = lead.email.toLowerCase();
      const phoneStr = (lead.phone ?? "").toLowerCase();
      return (
        nameStr.includes(query) ||
        emailStr.includes(query) ||
        phoneStr.includes(query)
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "alpha") {
        return (a.name ?? a.email).localeCompare(b.name ?? b.email);
      }
      const timeA = Date.parse(a.created_at) || 0;
      const timeB = Date.parse(b.created_at) || 0;
      return sortBy === "newest" ? timeB - timeA : timeA - timeB;
    });
  }, [
    initialLeads,
    sourceFilter,
    searchQuery,
    statusFilter,
    datePreset,
    fromDate,
    toDate,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedLeads = filteredLeads.slice(startIndex, startIndex + pageSize);

  const hasActiveFilters = Boolean(
    sourceFilter !== "all" ||
    searchQuery.trim() ||
    statusFilter !== "all" ||
    datePreset !== "all",
  );

  const resetFilters = () => {
    setSourceFilter("all");
    setSearchQuery("");
    setStatusFilter("all");
    setDatePreset("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const openLeadSidePanel = (lead: LeadRow) => {
    setSelectedLead(lead);
    setEditStatus(normalizeStatus(lead.status));
    setEditNotes(lead.notes ?? "");
    setIsEditingFields(false);
    setSidePanelError(null);
    setEditFields({
      name: lead.name ?? "",
      phone: lead.phone ?? "",
      email: lead.email,
      event_type: lead.event_type ?? "",
      event_name: lead.event_name ?? "",
      event_date: lead.event_date ?? "",
      instrument: lead.instrument ?? "",
      preferred: lead.preferred === "online" ? "online" : "offline",
      location: lead.location ?? "",
      message: lead.message ?? "",
    });
  };

  const handleQuickStatusChange = (lead: LeadRow, nextStatus: LeadStatus) => {
    setUpdatingLeadId(lead.id);
    startTransition(async () => {
      const result = await updateLeadAction({
        id: lead.id,
        status: nextStatus,
      });

      setUpdatingLeadId(null);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to update lead status.");
        return;
      }

      if (selectedLead?.id === lead.id) {
        setSelectedLead((prev) =>
          prev ? { ...prev, status: nextStatus } : null,
        );
        setEditStatus(nextStatus);
      }

      toast.success(
        `${lead.name || lead.email} updated to ${STATUS_LABELS[nextStatus]}.`,
      );
      router.refresh();
    });
  };

  const handleSaveSidePanel = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLead) return;
    setSidePanelError(null);

    startTransition(async () => {
      const payload = isEditingFields
        ? {
          id: selectedLead.id,
          status: editStatus,
          notes: editNotes,
          name: editFields.name || undefined,
          phone: editFields.phone || undefined,
          email: editFields.email,
          event_type: editFields.event_type,
          event_name: editFields.event_name,
          event_date: editFields.event_date,
          instrument: editFields.instrument,
          preferred: editFields.preferred,
          location: editFields.location,
          message: editFields.message,
        }
        : {
          id: selectedLead.id,
          status: editStatus,
          notes: editNotes,
        };

      const result = await updateLeadAction(payload);
      if (!result.ok) {
        const message = result.error ?? "Unable to save lead changes.";
        setSidePanelError(message);
        toast.error(message);
        return;
      }

      toast.success(result.message ?? "Lead updated.");
      setSelectedLead(null);
      router.refresh();
    });
  };

  const handleDeleteLead = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteLeadAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to delete lead.");
        return;
      }
      toast.success(result.message ?? "Lead deleted.");
      if (selectedLead?.id === deleteTarget.id) {
        setSelectedLead(null);
      }
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const handleExportCsv = () => {
    const headers = [
      "Lead ID",
      "Name",
      "Email",
      "Phone",
      "Lead Source",
      "Event Type",
      "Event Name",
      "Event Date",
      "Message",
      "Destination URL",
      "Date Received",
      "Lead Status",
      "Internal Notes",
    ];
    const rows = filteredLeads.map((lead) =>
      [
        escapeCsvCell(lead.id),
        escapeCsvCell(displayOrNotProvided(lead.name)),
        escapeCsvCell(lead.email),
        escapeCsvCell(displayOrNotProvided(lead.phone)),
        escapeCsvCell(resolveLeadSource(lead) === "link" ? "Link" : "Form"),
        escapeCsvCell(
          lead.event_type ||
          (resolveLeadSource(lead) === "form" ? lead.instrument : null) ||
          "Not Provided",
        ),
        escapeCsvCell(displayOrNotProvided(lead.event_name)),
        escapeCsvCell(lead.event_date ?? "Not Provided"),
        escapeCsvCell(displayOrNotProvided(lead.message)),
        escapeCsvCell(lead.destination_url ?? "Not Provided"),
        escapeCsvCell(lead.created_at),
        escapeCsvCell(STATUS_LABELS[normalizeStatus(lead.status)]),
        escapeCsvCell(lead.notes),
      ].join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `samson-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectedCallHref = selectedLead?.phone
    ? buildTelHref(selectedLead.phone)
    : null;
  const selectedWhatsAppHref = selectedLead
    ? buildLeadWhatsAppUrl(selectedLead)
    : null;
  const selectedEmailHref = selectedLead
    ? `mailto:${encodeURIComponent(selectedLead.email)}?subject=${encodeURIComponent(
      `Samson Music Academy — ${selectedLead.event_name ||
      selectedLead.event_type ||
      selectedLead.instrument ||
      "Enquiry Follow-up"
      }`,
    )}`
    : null;
  const selectedSourceCategory = selectedLead
    ? resolveLeadSource(selectedLead)
    : "form";
  const selectedDestinationHref = selectedLead?.destination_url
    ? sanitizeHttpUrl(selectedLead.destination_url)
    : null;

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Lead Tracking · Form & Link Leads"
        title="Leads Management"
        description="Track every website enquiry (Contact Us, Popup, and Event forms) alongside consent-captured external booking link clicks in Supabase."
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={filteredLeads.length === 0}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleExportCsv}
          >
            Export CSV ({filteredLeads.length})
          </Button>
        }
      />

      {initialError ? (
        <ErrorBanner
          message={initialError}
          schemaMissing={schemaMissing}
          onRetry={() => router.refresh()}
        />
      ) : null}

      {/* Top KPI Cards (Total, Form Leads, Link Leads, New, Converted) */}
      <section aria-label="Lead pipeline metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard
            label="Total Leads"
            value={schemaMissing || unconfigured ? null : stats.total}
            sublabel="Form & Link leads combined"
            icon={Inbox}
          />
          <StatCard
            label="Form Leads"
            value={schemaMissing || unconfigured ? null : stats.formCount}
            sublabel="Contact, Popup & Event forms"
            icon={FileText}
          />
          <StatCard
            label="Link Leads"
            value={schemaMissing || unconfigured ? null : stats.linkCount}
            sublabel="Captured booking link clicks"
            icon={Link2}
          />
          <StatCard
            label="New Leads"
            value={schemaMissing || unconfigured ? null : stats.newCount}
            sublabel="Awaiting first outreach"
            icon={Sparkles}
          />
          <StatCard
            label="Converted"
            value={schemaMissing || unconfigured ? null : stats.convertedCount}
            sublabel="Confirmed bookings & students"
            icon={CheckCircle2}
          />
        </div>
      </section>

      {/* Source Tabs (All / Form / Link), Search, Filters & Sort */}
      <div className="surface-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/70 pb-3.5">
          <div
            role="group"
            aria-label="Filter leads by source category"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { id: "all", label: "All Leads", count: stats.total },
                { id: "form", label: "Form Leads", count: stats.formCount },
                { id: "link", label: "Link Leads", count: stats.linkCount },
              ] as const
            ).map((tab) => {
              const active = sourceFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSourceFilter(tab.id);
                    setPage(1);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-navy text-cream shadow-soft"
                      : "border border-sand bg-surface-elevated text-deep-navy hover:bg-beige",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active ? "bg-cream/20 text-cream" : "bg-beige text-brown",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <label className="inline-flex items-center gap-2 text-muted">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort leads"
                className="rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-deep-navy focus:border-navy focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="alpha">Name (A–Z)</option>
              </select>
            </label>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brown hover:text-deep-navy"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search leads by name, email, or phone number..."
              aria-label="Search leads by name, email, or phone number"
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-status" className="sr-only">
              Filter by lead status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | LeadStatus);
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-date" className="sr-only">
              Filter by submission date
            </label>
            <select
              id="filter-date"
              value={datePreset}
              onChange={(e) => {
                setDatePreset(e.target.value as DatePreset);
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="custom">Custom range</option>
            </select>
          </div>
        </div>

        {datePreset === "custom" ? (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <span>From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1.5 text-xs text-deep-navy"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <span>To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1.5 text-xs text-deep-navy"
              />
            </label>
          </div>
        ) : null}
      </div>

      {/* Empty State or 10-Column Responsive Leads Table (hidden when load error banner is shown) */}
      {initialError && initialLeads.length === 0 ? null : filteredLeads.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={
            initialLeads.length === 0
              ? "No enquiries have been received yet."
              : "No results found."
          }
          description={
            initialLeads.length === 0
              ? "Form enquiries (Contact Us, Popup, Event Forms) and consented external booking link clicks will appear here automatically."
              : "Try adjusting your search or filters."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={resetFilters}
              >
                Reset Filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="surface-card overflow-hidden">
          {/* Desktop / Tablet 10-Column Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1140px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand bg-beige/45 text-[11px] font-semibold uppercase tracking-[0.13em] text-brown">
                  <th className="px-4 py-3.5">Lead ID</th>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Lead Source</th>
                  <th className="px-4 py-3.5">Event Type</th>
                  <th className="px-4 py-3.5">Event Name</th>
                  <th className="px-4 py-3.5">Event Date</th>
                  <th className="px-4 py-3.5">Date Received</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {paginatedLeads.map((lead) => {
                  const sourceCat = resolveLeadSource(lead);
                  const status = normalizeStatus(lead.status);
                  const isRowUpdating = isPending && updatingLeadId === lead.id;
                  const telHref = lead.phone ? buildTelHref(lead.phone) : null;
                  const eventTypeDisplay =
                    sourceCat === "link"
                      ? lead.event_type || "Not Provided"
                      : lead.event_type || lead.instrument || "Not Provided";

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => openLeadSidePanel(lead)}
                      className="cursor-pointer transition-colors hover:bg-beige/35"
                    >
                      <td
                        className="px-4 py-3.5 align-middle font-mono text-xs text-muted whitespace-nowrap"
                        title={lead.id}
                      >
                        #{lead.id.slice(0, 8)}
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <p className="font-medium text-deep-navy">
                          {displayOrNotProvided(lead.name)}
                        </p>
                        <StatusBadge tone={status} className="mt-1" />
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={`mailto:${lead.email}`}
                          className="text-deep-navy underline-offset-2 hover:text-brown hover:underline break-all"
                        >
                          {lead.email}
                        </a>
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle text-xs whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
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

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <LeadSourceBadge source={sourceCat} />
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-deep-navy">
                        {eventTypeDisplay}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-deep-navy">
                        {displayOrNotProvided(lead.event_name)}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-muted whitespace-nowrap">
                        {formatEventDate(lead.event_date)}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-muted whitespace-nowrap">
                        {formatDateTime(lead.created_at)}
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isRowUpdating}
                            onClick={() => openLeadSidePanel(lead)}
                            aria-label={`View lead ${lead.name || lead.email}`}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 text-xs font-medium text-deep-navy hover:border-tan hover:bg-beige disabled:opacity-50"
                          >
                            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(lead)}
                            aria-label={`Delete lead ${lead.name || lead.email}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:border-error/45 hover:bg-error/10 disabled:opacity-50"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="divide-y divide-sand/70 md:hidden">
            {paginatedLeads.map((lead) => {
              const sourceCat = resolveLeadSource(lead);
              const status = normalizeStatus(lead.status);
              const isRowUpdating = isPending && updatingLeadId === lead.id;
              const telHref = lead.phone ? buildTelHref(lead.phone) : null;
              const eventTypeDisplay =
                sourceCat === "link"
                  ? lead.event_type || "Not Provided"
                  : lead.event_type || lead.instrument || "Not Provided";

              return (
                <article
                  key={lead.id}
                  onClick={() => openLeadSidePanel(lead)}
                  className="cursor-pointer space-y-2.5 p-4 transition-colors hover:bg-beige/35"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-deep-navy">
                        {displayOrNotProvided(lead.name)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        #{lead.id.slice(0, 8)} · {formatDateTime(lead.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <LeadSourceBadge source={sourceCat} />
                      <StatusBadge tone={status} />
                    </div>
                  </div>

                  <div
                    className="space-y-1 text-xs text-muted"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="break-all">
                      <span className="font-medium text-brown">Email: </span>
                      <a
                        href={`mailto:${lead.email}`}
                        className="text-deep-navy underline-offset-2 hover:underline"
                      >
                        {lead.email}
                      </a>
                    </p>
                    <p>
                      <span className="font-medium text-brown">Phone: </span>
                      {telHref && lead.phone ? (
                        <a
                          href={telHref}
                          className="font-medium text-deep-navy underline-offset-2 hover:underline"
                        >
                          {lead.phone}
                        </a>
                      ) : (
                        <span>Not Provided</span>
                      )}
                    </p>
                    <p>
                      <span className="font-medium text-brown">Enquiry: </span>
                      <span className="text-deep-navy">{eventTypeDisplay}</span>
                    </p>
                  </div>

                  <div
                    className="flex items-center justify-end gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={isRowUpdating}
                      onClick={() => openLeadSidePanel(lead)}
                      aria-label={`View lead ${lead.name || lead.email}`}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 text-xs font-medium text-deep-navy hover:border-tan hover:bg-beige disabled:opacity-50"
                    >
                      <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteTarget(lead)}
                      aria-label={`Delete lead ${lead.name || lead.email}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:border-error/45 hover:bg-error/10 disabled:opacity-50"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col gap-3 border-t border-sand bg-beige/30 px-4 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-muted">
              <span>
                Showing{" "}
                <strong className="text-deep-navy">{startIndex + 1}</strong>–
                <strong className="text-deep-navy">
                  {Math.min(startIndex + pageSize, filteredLeads.length)}
                </strong>{" "}
                of{" "}
                <strong className="text-deep-navy">
                  {filteredLeads.length}
                </strong>{" "}
                leads
              </span>

              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Leads per page"
                  className="rounded-[8px] border border-sand bg-surface-elevated px-2 py-1 text-xs text-deep-navy"
                >
                  {[10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 font-medium text-deep-navy hover:bg-beige disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>

              <span className="px-2 font-medium text-deep-navy">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 font-medium text-deep-navy hover:bg-beige disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Lead Information Side Panel */}
      <AdminSidePanel
        isOpen={Boolean(selectedLead)}
        onClose={() => !isPending && setSelectedLead(null)}
        title={
          selectedLead
            ? selectedLead.name || selectedLead.email
            : "Lead Details"
        }
        subtitle={
          selectedLead
            ? `#${selectedLead.id.slice(0, 8)} · ${resolveFormOriginLabel(selectedLead)} · ${formatDateTime(selectedLead.created_at)}`
            : undefined
        }
        headerActions={
          selectedLead ? (
            <div className="flex items-center gap-2">
              <LeadSourceBadge source={selectedSourceCategory} />
              <StatusBadge tone={normalizeStatus(selectedLead.status)} />
            </div>
          ) : null
        }
      >
        {selectedLead ? (
          <form onSubmit={handleSaveSidePanel} className="space-y-6">
            {sidePanelError ? (
              <ErrorBanner title="Validation or Save Error" message={sidePanelError} />
            ) : null}

            {/* Quick Contact Actions */}
            <div className="grid grid-cols-3 gap-2.5">
              {selectedCallHref ? (
                <a
                  href={selectedCallHref}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] border border-sand bg-beige/45 px-3 py-3 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige"
                >
                  <PhoneCall aria-hidden="true" className="h-4 w-4 text-brown" />
                  <span>Call</span>
                </a>
              ) : null}

              {selectedWhatsAppHref ? (
                <a
                  href={selectedWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] border border-success/40 bg-success/10 px-3 py-3 text-xs font-medium text-success transition-colors hover:bg-success/18"
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              ) : null}

              {selectedEmailHref ? (
                <a
                  href={selectedEmailHref}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] border border-sand bg-beige/45 px-3 py-3 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige"
                >
                  <Mail aria-hidden="true" className="h-4 w-4 text-brown" />
                  <span>Email</span>
                </a>
              ) : null}
            </div>

            {/* Lead Details Card / Inline Edit Switch */}
            <div className="rounded-[12px] border border-sand bg-beige/25 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                  {selectedSourceCategory === "link"
                    ? "Link Lead Details"
                    : "Form Lead Details"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingFields((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-navy hover:text-brown"
                >
                  <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>
                    {isEditingFields ? "Cancel Edit" : "Edit Lead Info"}
                  </span>
                </button>
              </div>

              {isEditingFields ? (
                <div className="space-y-3">
                  <Input
                    label="Full Name"
                    value={editFields.name}
                    onChange={(e) =>
                      setEditFields((prev) => ({ ...prev, name: e.target.value }))
                    }
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Phone Number"
                      value={editFields.phone}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      required
                      value={editFields.email}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Event Type"
                      value={editFields.event_type}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          event_type: e.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Event Name"
                      value={editFields.event_name}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          event_name: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Event Date"
                      type="date"
                      value={editFields.event_date}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          event_date: e.target.value,
                        }))
                      }
                    />
                    <Input
                      label="Instrument"
                      value={editFields.instrument}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          instrument: e.target.value,
                        }))
                      }
                      placeholder={classNames[0] ?? "Piano / Guitar..."}
                    />
                  </div>
                  <Input
                    label="City / Location"
                    value={editFields.location}
                    onChange={(e) =>
                      setEditFields((prev) => ({
                        ...prev,
                        location: e.target.value,
                      }))
                    }
                  />
                  <div>
                    <label
                      htmlFor="edit-lead-msg"
                      className="mb-1.5 block text-sm font-medium text-deep-navy"
                    >
                      Inquiry Message
                    </label>
                    <textarea
                      id="edit-lead-msg"
                      rows={3}
                      value={editFields.message}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          message: e.target.value,
                        }))
                      }
                      className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy"
                    />
                  </div>
                </div>
              ) : selectedSourceCategory === "link" ? (
                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Name
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {displayOrNotProvided(selectedLead.name)}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Email
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy break-all">
                      <a
                        href={selectedEmailHref ?? `mailto:${selectedLead.email}`}
                        className="hover:text-brown hover:underline"
                      >
                        {selectedLead.email}
                      </a>
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Phone Number
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {selectedCallHref && selectedLead.phone ? (
                        <a
                          href={selectedCallHref}
                          className="inline-flex items-center gap-1 hover:text-brown hover:underline"
                        >
                          <Phone aria-hidden="true" className="h-3 w-3 text-brown" />
                          <span>{selectedLead.phone}</span>
                        </a>
                      ) : (
                        <span className="text-muted">Not Provided</span>
                      )}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Event Name
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {displayOrNotProvided(selectedLead.event_name)}
                    </dd>
                  </div>

                  <div className="sm:col-span-2 rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Original Destination URL
                    </dt>
                    <dd className="mt-1 break-all font-medium text-deep-navy">
                      {selectedDestinationHref ? (
                        <a
                          href={selectedDestinationHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-brown underline hover:text-deep-navy"
                        >
                          <span>{selectedDestinationHref}</span>
                          <ExternalLink
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0"
                          />
                        </a>
                      ) : (
                        <span className="text-muted">Not Provided</span>
                      )}
                    </dd>
                  </div>

                  <div className="sm:col-span-2 rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Submission Date
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-medium text-deep-navy">
                      <Clock aria-hidden="true" className="h-3 w-3 text-brown" />
                      <span>{formatDateTime(selectedLead.created_at)}</span>
                    </dd>
                  </div>
                </dl>
              ) : (
                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Name
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {displayOrNotProvided(selectedLead.name)}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Phone
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {selectedCallHref && selectedLead.phone ? (
                        <a
                          href={selectedCallHref}
                          className="inline-flex items-center gap-1 hover:text-brown hover:underline"
                        >
                          <Phone aria-hidden="true" className="h-3 w-3 text-brown" />
                          <span>{selectedLead.phone}</span>
                        </a>
                      ) : (
                        <span className="text-muted">Not Provided</span>
                      )}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Email
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy break-all">
                      <a
                        href={selectedEmailHref ?? `mailto:${selectedLead.email}`}
                        className="hover:text-brown hover:underline"
                      >
                        {selectedLead.email}
                      </a>
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Event Type
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {selectedLead.event_type ||
                        selectedLead.instrument ||
                        "Not Provided"}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Event Name
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {displayOrNotProvided(selectedLead.event_name)}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Event Date
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1 font-medium text-deep-navy">
                      <Calendar aria-hidden="true" className="h-3 w-3 text-brown" />
                      <span>{formatEventDate(selectedLead.event_date)}</span>
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Submission Date
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1 font-medium text-deep-navy">
                      <Clock aria-hidden="true" className="h-3 w-3 text-brown" />
                      <span>{formatDateTime(selectedLead.created_at)}</span>
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Location / Mode
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1 font-medium text-deep-navy">
                      <MapPin aria-hidden="true" className="h-3 w-3 text-brown" />
                      <span>
                        {selectedLead.location || "Not Provided"}
                        {selectedLead.preferred
                          ? ` (${selectedLead.preferred})`
                          : ""}
                      </span>
                    </dd>
                  </div>

                  <div className="sm:col-span-2 rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Message
                    </dt>
                    <dd className="mt-1 leading-relaxed text-deep-navy whitespace-pre-wrap">
                      {selectedLead.message?.trim() || "Not Provided"}
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            {/* Lead Status Management */}
            <div>
              <label
                htmlFor="sidepanel-lead-status"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Lead Status
              </label>
              <select
                id="sidepanel-lead-status"
                value={editStatus}
                onChange={(e) => {
                  const next = e.target.value as LeadStatus;
                  setEditStatus(next);
                  if (!isEditingFields) {
                    handleQuickStatusChange(selectedLead, next);
                  }
                }}
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              >
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            {/* Private Administrator Internal Notes */}
            <div>
              <label
                htmlFor="sidepanel-lead-notes"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Internal Administrator Notes{" "}
                <span className="text-xs font-normal text-muted">
                  (Private to admins only)
                </span>
              </label>
              <textarea
                id="sidepanel-lead-notes"
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Log follow-up calls, pricing quotes, scheduled dates, or internal notes..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeleteTarget(selectedLead)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-error/35 px-3.5 text-xs font-medium text-error hover:bg-error/10"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Delete Lead</span>
              </button>

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setSelectedLead(null)}
                >
                  Close
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isPending}
                >
                  Save Lead
                </Button>
              </div>
            </div>
          </form>
        ) : null}
      </AdminSidePanel>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete lead from "${deleteTarget?.name || deleteTarget?.email || ""}"?`}
        description="This permanently deletes the lead record from Supabase. This action cannot be undone."
        confirmLabel="Delete Lead"
        isLoading={isPending}
        onConfirm={handleDeleteLead}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
