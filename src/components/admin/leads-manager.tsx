"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  Eye,
  Inbox,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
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
import { buildTelHref, buildWhatsAppUrl, formatDate } from "@/lib/utils/format";
import type { LeadStatus } from "@/types";

export interface LeadsManagerProps {
  initialLeads: LeadRow[];
  classNames: string[];
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  trial_scheduled: "Trial Class Scheduled",
  converted: "Converted",
  not_interested: "Not Interested",
  closed: "Closed",
};

type DatePreset = "all" | "today" | "7d" | "30d" | "custom";
type SortOption = "newest" | "oldest" | "alpha";

interface EditLeadFields {
  name: string;
  phone: string;
  email: string;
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

function buildLeadWhatsAppUrl(lead: LeadRow): string | null {
  const digits = lead.phone.replace(/[^\d]/g, "");
  const normalizedPhone =
    digits.length === 10 && /^[6-9]/.test(digits) ? `91${digits}` : digits;
  return buildWhatsAppUrl(
    normalizedPhone,
    `Hi ${lead.name}, thank you for contacting Samson Music Academy regarding ${lead.instrument} classes.`,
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

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");
  const [instrumentFilter, setInstrumentFilter] = useState<string>("all");
  const [preferredFilter, setPreferredFilter] = useState<
    "all" | "online" | "offline"
  >("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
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
    instrument: "",
    preferred: "offline",
    location: "",
    message: "",
  });

  const [deleteTarget, setDeleteTarget] = useState<LeadRow | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Dynamic Supabase KPI metrics
  const stats = useMemo(() => {
    let newCount = 0;
    let contactedCount = 0;
    let convertedCount = 0;
    let closedCount = 0;

    for (const lead of initialLeads) {
      const s = normalizeStatus(lead.status);
      if (s === "new") newCount += 1;
      else if (s === "contacted") contactedCount += 1;
      else if (s === "converted") convertedCount += 1;
      else if (s === "closed") closedCount += 1;
    }

    return {
      total: initialLeads.length,
      newCount,
      contactedCount,
      convertedCount,
      closedCount,
    };
  }, [initialLeads]);

  const instrumentOptions = useMemo(() => {
    const seen = new Set<string>(classNames);
    for (const lead of initialLeads) {
      const inst = lead.instrument?.trim();
      if (inst) seen.add(inst);
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
  }, [classNames, initialLeads]);

  const locationOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const lead of initialLeads) {
      const loc = lead.location?.trim();
      if (loc) seen.add(loc);
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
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
      const normalized = normalizeStatus(lead.status);
      if (statusFilter !== "all" && normalized !== statusFilter) return false;
      if (instrumentFilter !== "all" && lead.instrument.trim() !== instrumentFilter) {
        return false;
      }
      if (
        preferredFilter !== "all" &&
        lead.preferred.toLowerCase() !== preferredFilter
      ) {
        return false;
      }
      if (locationFilter !== "all" && lead.location.trim() !== locationFilter) {
        return false;
      }

      const leadDay = lead.created_at.slice(0, 10);
      if (datePreset === "today" && leadDay !== todayStr) return false;
      if (datePreset === "7d" && leadDay < sevenDaysAgo) return false;
      if (datePreset === "30d" && leadDay < thirtyDaysAgo) return false;
      if (datePreset === "custom") {
        if (fromDate && leadDay < fromDate) return false;
        if (toDate && leadDay > toDate) return false;
      }

      if (!query) return true;
      return (
        lead.name.toLowerCase().includes(query) ||
        lead.phone.toLowerCase().includes(query) ||
        lead.email.toLowerCase().includes(query)
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "alpha") {
        return a.name.localeCompare(b.name);
      }
      const timeA = Date.parse(a.created_at) || 0;
      const timeB = Date.parse(b.created_at) || 0;
      return sortBy === "newest" ? timeB - timeA : timeA - timeB;
    });
  }, [
    initialLeads,
    searchQuery,
    statusFilter,
    instrumentFilter,
    preferredFilter,
    locationFilter,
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
    searchQuery.trim() ||
      statusFilter !== "all" ||
      instrumentFilter !== "all" ||
      preferredFilter !== "all" ||
      locationFilter !== "all" ||
      datePreset !== "all",
  );

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setInstrumentFilter("all");
    setPreferredFilter("all");
    setLocationFilter("all");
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
    setEditFields({
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      instrument: lead.instrument,
      preferred: lead.preferred === "online" ? "online" : "offline",
      location: lead.location,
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

      toast.success(`${lead.name} updated to ${STATUS_LABELS[nextStatus]}.`);
      router.refresh();
    });
  };

  const handleSaveSidePanel = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLead) return;

    startTransition(async () => {
      const payload = isEditingFields
        ? {
            id: selectedLead.id,
            status: editStatus,
            notes: editNotes,
            name: editFields.name,
            phone: editFields.phone,
            email: editFields.email,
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
        toast.error(result.error ?? "Unable to save lead changes.");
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
      "Student Name",
      "Phone Number",
      "Email Address",
      "Instrument",
      "Learning Preference",
      "Location",
      "Message",
      "Submission Date",
      "Lead Status",
      "Internal Notes",
      "Source",
    ];
    const rows = filteredLeads.map((lead) =>
      [
        escapeCsvCell(lead.name),
        escapeCsvCell(lead.phone),
        escapeCsvCell(lead.email),
        escapeCsvCell(lead.instrument),
        escapeCsvCell(lead.preferred),
        escapeCsvCell(lead.location),
        escapeCsvCell(lead.message),
        escapeCsvCell(lead.created_at),
        escapeCsvCell(STATUS_LABELS[normalizeStatus(lead.status)]),
        escapeCsvCell(lead.notes),
        escapeCsvCell(lead.source),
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

  const selectedCallHref = selectedLead ? buildTelHref(selectedLead.phone) : null;
  const selectedWhatsAppHref = selectedLead
    ? buildLeadWhatsAppUrl(selectedLead)
    : null;
  const selectedEmailHref = selectedLead
    ? `mailto:${encodeURIComponent(selectedLead.email)}?subject=${encodeURIComponent(
        `Samson Music Academy — ${selectedLead.instrument} Enquiry`,
      )}`
    : null;

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Enquiries · leads"
        title="Leads Management"
        description="Manage student enquiries captured from the Samson website, track follow-up stages, log private notes, and export reports."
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
        <ErrorBanner message={initialError} schemaMissing={schemaMissing} />
      ) : null}

      {/* Top 5 Dynamic Statistic Cards */}
      <section aria-label="Lead pipeline metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard
            label="Total Leads"
            value={schemaMissing || unconfigured ? null : stats.total}
            sublabel="All enquiries in Supabase"
            icon={Inbox}
          />
          <StatCard
            label="New Leads"
            value={schemaMissing || unconfigured ? null : stats.newCount}
            sublabel="Awaiting first outreach"
            icon={Sparkles}
          />
          <StatCard
            label="Contacted Leads"
            value={schemaMissing || unconfigured ? null : stats.contactedCount}
            sublabel="Initial outreach sent"
            icon={Clock}
          />
          <StatCard
            label="Converted Leads"
            value={schemaMissing || unconfigured ? null : stats.convertedCount}
            sublabel="Enrolled students"
            icon={CheckCircle2}
          />
          <StatCard
            label="Closed Leads"
            value={schemaMissing || unconfigured ? null : stats.closedCount}
            sublabel="Completed / archived"
            icon={XCircle}
          />
        </div>
      </section>

      {/* Search, Multi-Filters & Sort Toolbar */}
      <div className="surface-card p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, phone, or email..."
              aria-label="Search leads by student name, phone, or email"
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="filter-instrument" className="sr-only">
              Filter by instrument
            </label>
            <select
              id="filter-instrument"
              value={instrumentFilter}
              onChange={(e) => {
                setInstrumentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">All Instruments</option>
              {instrumentOptions.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="filter-preference" className="sr-only">
              Filter by learning preference
            </label>
            <select
              id="filter-preference"
              value={preferredFilter}
              onChange={(e) => {
                setPreferredFilter(
                  e.target.value as "all" | "online" | "offline",
                );
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">Online &amp; Offline</option>
              <option value="offline">Offline (Studio)</option>
              <option value="online">Online</option>
            </select>
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="filter-location" className="sr-only">
              Filter by location
            </label>
            <select
              id="filter-location"
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">All Locations</option>
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2">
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
          <div className="grid grid-cols-1 gap-3 border-t border-sand/70 pt-3 sm:grid-cols-2 md:max-w-lg">
            <Input
              label="From Date"
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="To Date"
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-sand/70 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter leads by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(["all", ...LEAD_STATUSES] as const).map((status) => {
              const active = statusFilter === status;
              const count =
                status === "all"
                  ? initialLeads.length
                  : initialLeads.filter(
                      (l) => normalizeStatus(l.status) === status,
                    ).length;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setStatusFilter(status);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-navy text-cream shadow-soft"
                      : "border border-sand bg-cream text-deep-navy hover:bg-beige",
                  )}
                >
                  {status === "all" ? "All" : STATUS_LABELS[status]} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brown hover:text-navy"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Reset filters</span>
              </button>
            ) : (
              <span />
            )}

            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort leads"
                className="rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-deep-navy focus:border-navy focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="alpha">Alphabetical (A–Z)</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Empty State or 9-Column Leads Table */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={
            initialLeads.length === 0
              ? "No enquiries recorded yet"
              : "No matching leads found"
          }
          description={
            initialLeads.length === 0
              ? "Enquiries submitted through the Samson homepage and trial popup are stored in Supabase `leads` and appear here automatically."
              : "Adjust your search, instrument, preference, location, status, or date filters."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={resetFilters}
              >
                Reset All Filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand bg-beige/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                  <th className="px-4 py-3.5">Student Name</th>
                  <th className="px-4 py-3.5">Phone Number</th>
                  <th className="px-4 py-3.5">Email Address</th>
                  <th className="px-4 py-3.5">Instrument</th>
                  <th className="px-4 py-3.5">Learning Preference</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Submission Date</th>
                  <th className="px-4 py-3.5">Lead Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {paginatedLeads.map((lead) => {
                  const status = normalizeStatus(lead.status);
                  const isRowUpdating = isPending && updatingLeadId === lead.id;
                  const telHref = buildTelHref(lead.phone);

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => openLeadSidePanel(lead)}
                      className="cursor-pointer transition-colors hover:bg-beige/35"
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <p className="font-medium text-deep-navy">
                          {lead.name}
                        </p>
                        <p className="text-[11px] text-muted">
                          {lead.source === "popup" ? "Popup Form" : "Contact Form"}
                        </p>
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle text-xs whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {telHref ? (
                          <a
                            href={telHref}
                            className="font-medium text-deep-navy underline-offset-2 hover:text-brown hover:underline"
                          >
                            {lead.phone}
                          </a>
                        ) : (
                          <span>{lead.phone}</span>
                        )}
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

                      <td className="px-4 py-3.5 align-middle text-xs font-medium text-deep-navy">
                        {lead.instrument}
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <span className="inline-flex rounded-full border border-sand bg-beige/70 px-2.5 py-0.5 text-[11px] font-medium capitalize text-deep-navy">
                          {lead.preferred}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-muted">
                        {lead.location}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-muted whitespace-nowrap">
                        {formatDate(lead.created_at)}
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-col gap-1">
                          <StatusBadge tone={status} />
                          <select
                            aria-label={`Change status for ${lead.name}`}
                            disabled={isRowUpdating}
                            value={status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                lead,
                                e.target.value as LeadStatus,
                              )
                            }
                            className="max-w-[165px] rounded-[8px] border border-sand bg-surface-elevated px-2 py-1 text-[11px] font-medium text-deep-navy focus:border-navy focus:outline-none disabled:opacity-50"
                          >
                            {LEAD_STATUSES.map((opt) => (
                              <option key={opt} value={opt}>
                                {STATUS_LABELS[opt]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td
                        className="px-4 py-3.5 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openLeadSidePanel(lead)}
                            aria-label={`View profile for ${lead.name}`}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 text-xs font-medium text-deep-navy hover:border-tan hover:bg-beige"
                          >
                            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(lead)}
                            aria-label={`Delete lead from ${lead.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:border-error/45 hover:bg-error/10"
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

      {/* Detailed Lead Information Slide-Over Side Panel */}
      <AdminSidePanel
        isOpen={Boolean(selectedLead)}
        onClose={() => !isPending && setSelectedLead(null)}
        title={selectedLead ? selectedLead.name : "Lead Details"}
        subtitle={
          selectedLead
            ? `Submitted ${formatDateTime(selectedLead.created_at)} · ${
                selectedLead.source === "popup"
                  ? "Popup Form"
                  : "Website Contact Form"
              }`
            : undefined
        }
        headerActions={
          selectedLead ? (
            <StatusBadge tone={normalizeStatus(selectedLead.status)} />
          ) : null
        }
      >
        {selectedLead ? (
          <form onSubmit={handleSaveSidePanel} className="space-y-6">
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
                  className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] border border-[#25D366]/45 bg-[#25D366]/10 px-3 py-3 text-xs font-medium text-[#1b8c45] transition-colors hover:bg-[#25D366]/18"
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
                  Student Enquiry Profile
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingFields((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-navy hover:text-brown"
                >
                  <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>
                    {isEditingFields ? "Cancel Edit" : "Edit Lead Information"}
                  </span>
                </button>
              </div>

              {isEditingFields ? (
                <div className="space-y-3">
                  <Input
                    label="Full Name"
                    required
                    value={editFields.name}
                    onChange={(e) =>
                      setEditFields((prev) => ({ ...prev, name: e.target.value }))
                    }
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Phone Number"
                      required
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
                      label="Selected Instrument"
                      required
                      value={editFields.instrument}
                      onChange={(e) =>
                        setEditFields((prev) => ({
                          ...prev,
                          instrument: e.target.value,
                        }))
                      }
                    />
                    <div>
                      <label
                        htmlFor="edit-lead-pref"
                        className="mb-1.5 block text-sm font-medium text-deep-navy"
                      >
                        Learning Preference
                      </label>
                      <select
                        id="edit-lead-pref"
                        value={editFields.preferred}
                        onChange={(e) =>
                          setEditFields((prev) => ({
                            ...prev,
                            preferred:
                              e.target.value === "online" ? "online" : "offline",
                          }))
                        }
                        className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy"
                      >
                        <option value="offline">Offline</option>
                        <option value="online">Online</option>
                      </select>
                    </div>
                  </div>
                  <Input
                    label="City / Location"
                    required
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
              ) : (
                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Phone Number
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {selectedCallHref ? (
                        <a
                          href={selectedCallHref}
                          className="inline-flex items-center gap-1 hover:text-brown hover:underline"
                        >
                          <Phone aria-hidden="true" className="h-3 w-3 text-brown" />
                          <span>{selectedLead.phone}</span>
                        </a>
                      ) : (
                        selectedLead.phone
                      )}
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Email Address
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
                      Instrument &amp; Preference
                    </dt>
                    <dd className="mt-1 font-medium text-deep-navy">
                      {selectedLead.instrument} ·{" "}
                      <span className="capitalize">{selectedLead.preferred}</span>
                    </dd>
                  </div>

                  <div className="rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      City &amp; Location
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1 font-medium text-deep-navy">
                      <MapPin aria-hidden="true" className="h-3 w-3 text-brown" />
                      <span>{selectedLead.location}</span>
                    </dd>
                  </div>

                  <div className="sm:col-span-2 rounded-[8px] border border-sand/80 bg-surface-elevated p-3">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      Complete Inquiry Message
                    </dt>
                    <dd className="mt-1 leading-relaxed text-deep-navy whitespace-pre-wrap">
                      {selectedLead.message?.trim() ||
                        "No additional message included in this enquiry."}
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
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Log phone outreach outcomes, trial class slot scheduled, fee discussion, or next steps..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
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
        title={`Delete enquiry from "${deleteTarget?.name ?? ""}"?`}
        description="This permanently deletes this student lead record and its internal notes from Supabase. Consider setting Lead Status to Closed if you prefer to retain history."
        confirmLabel="Delete Lead"
        isLoading={isPending}
        onConfirm={handleDeleteLead}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
