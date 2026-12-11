"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileEdit,
  LayoutGrid,
  List,
  MonitorPlay,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  StatCard,
  StatusBadge,
} from "@/components/admin";
import { TestimonialsCarousel } from "@/components/sections/testimonials-carousel";
import { Button, Input } from "@/components/ui";
import {
  createTestimonialAction,
  deleteTestimonialAction,
  toggleTestimonialActiveAction,
  updateTestimonialAction,
} from "@/lib/admin/actions";
import type { TestimonialItem } from "@/lib/config/testimonials";
import { TESTIMONIAL_RELATIONSHIPS } from "@/lib/schemas/admin";
import type { TestimonialRow } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

export interface TestimonialsManagerProps {
  initialTestimonials: TestimonialRow[];
  extendedSchemaMissing: boolean;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

interface StagedAvatarFile {
  file: File;
  previewUrl: string;
}

interface TestimonialFormState {
  quote: string;
  author_label: string;
  relationship: string;
  instrument: string;
  avatar_url: string;
  display_order: string;
  is_active: boolean;
}

type SortOrder = "newest" | "oldest" | "order";

const EMPTY_FORM: TestimonialFormState = {
  quote: "",
  author_label: "",
  relationship: "Student",
  instrument: "",
  avatar_url: "",
  display_order: "0",
  is_active: true,
};

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

function validateSelectedAvatar(file: File): string | null {
  const allowed = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ]);
  if (!allowed.has(file.type)) {
    return "Please choose a JPG, PNG, WebP, or AVIF profile image.";
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return "Profile image must be under 5 MB.";
  }
  return null;
}

async function uploadAvatarToStorage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", "testimonials");

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body,
  });

  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean;
    url?: string;
    error?: string;
  } | null;

  if (!response.ok || !payload?.url) {
    throw new Error(
      payload?.error ?? "Unable to upload profile image to Supabase Storage.",
    );
  }

  return payload.url;
}

export function TestimonialsManager({
  initialTestimonials,
  initialError,
  schemaMissing,
  unconfigured,
}: TestimonialsManagerProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [instrumentFilter, setInstrumentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  const [editingItem, setEditingItem] = useState<TestimonialRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState<TestimonialFormState>(EMPTY_FORM);
  const [stagedAvatar, setStagedAvatar] = useState<StagedAvatarFile | null>(
    null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [previewData, setPreviewData] = useState<{
    item: TestimonialItem;
    isVisible: boolean;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<TestimonialRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalCount = initialTestimonials.length;
  const publishedCount = useMemo(
    () => initialTestimonials.filter((t) => t.is_active).length,
    [initialTestimonials],
  );
  const unpublishedCount = totalCount - publishedCount;

  const instrumentFilterOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of initialTestimonials) {
      const inst = item.instrument?.trim();
      if (inst) set.add(inst);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [initialTestimonials]);

  const filteredTestimonials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = initialTestimonials.filter((item) => {
      if (statusFilter === "published" && !item.is_active) return false;
      if (statusFilter === "unpublished" && item.is_active) return false;

      if (instrumentFilter !== "all") {
        const inst = item.instrument?.trim() || "Unassigned";
        if (inst !== instrumentFilter) return false;
      }

      if (!q) return true;
      return (
        item.author_label.toLowerCase().includes(q) ||
        item.instrument.toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === "order") {
        return a.display_order - b.display_order;
      }
      const timeA = Date.parse(a.created_at || a.updated_at || "") || 0;
      const timeB = Date.parse(b.created_at || b.updated_at || "") || 0;
      if (sortOrder === "newest") {
        if (timeB !== timeA) return timeB - timeA;
        return b.display_order - a.display_order;
      }
      if (timeA !== timeB) return timeA - timeB;
      return a.display_order - b.display_order;
    });
  }, [
    initialTestimonials,
    searchQuery,
    instrumentFilter,
    statusFilter,
    sortOrder,
  ]);

  useEffect(() => {
    return () => {
      if (stagedAvatar) {
        URL.revokeObjectURL(stagedAvatar.previewUrl);
      }
    };
  }, [stagedAvatar]);

  const clearStagedAvatar = () => {
    if (stagedAvatar) {
      URL.revokeObjectURL(stagedAvatar.previewUrl);
      setStagedAvatar(null);
    }
  };

  const closeModal = () => {
    if (isPending || isUploading) return;
    clearStagedAvatar();
    setIsModalOpen(false);
  };

  const openCreateModal = () => {
    clearStagedAvatar();
    setEditingItem(null);
    setFormState({
      ...EMPTY_FORM,
      display_order: String(initialTestimonials.length),
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: TestimonialRow) => {
    clearStagedAvatar();
    setEditingItem(item);
    setFormState({
      quote: item.quote,
      author_label: item.author_label,
      relationship: item.relationship ?? "",
      instrument: item.instrument,
      avatar_url: item.avatar_url ?? "",
      display_order: String(item.display_order ?? 0),
      is_active: item.is_active,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleStageAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateSelectedAvatar(file);
    if (validationError) {
      setFormError(validationError);
      toast.error(validationError);
      return;
    }

    setFormError(null);
    clearStagedAvatar();
    setStagedAvatar({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  };

  const handleRemoveAvatar = () => {
    clearStagedAvatar();
    setFormState((prev) => ({ ...prev, avatar_url: "" }));
  };

  const submitTestimonialForm = async (publishState: boolean) => {
    setFormError(null);

    let resolvedAvatarUrl = formState.avatar_url.trim();
    if (stagedAvatar) {
      setIsUploading(true);
      try {
        resolvedAvatarUrl = await uploadAvatarToStorage(stagedAvatar.file);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Unable to upload profile image to Supabase Storage.";
        setFormError(msg);
        toast.error(msg);
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    const payload = {
      quote: formState.quote,
      author_label: formState.author_label,
      relationship: formState.relationship,
      instrument: formState.instrument,
      avatar_url: resolvedAvatarUrl,
      display_order: Number(formState.display_order || 0),
      is_active: publishState,
    };

    startTransition(async () => {
      const result = editingItem
        ? await updateTestimonialAction(editingItem.id, payload)
        : await createTestimonialAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save testimonial.");
        return;
      }

      toast.success(result.message ?? "Saved.");
      clearStagedAvatar();
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleToggle = (item: TestimonialRow) => {
    startTransition(async () => {
      const result = await toggleTestimonialActiveAction(
        item.id,
        !item.is_active,
      );
      if (!result.ok) {
        toast.error(result.error ?? "Unable to update visibility.");
        return;
      }
      toast.success(result.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteTestimonialAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to delete testimonial.");
        return;
      }
      toast.success(result.message ?? "Testimonial deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const activeAvatarPreview =
    stagedAvatar?.previewUrl || formState.avatar_url.trim() || null;

  const openRowPreview = (row: TestimonialRow) => {
    setPreviewData({
      item: {
        id: row.id,
        quote: row.quote,
        authorLabel: row.author_label,
        instrument: row.instrument,
        relationship: row.relationship?.trim() || undefined,
        avatarUrl: row.avatar_url?.trim() || undefined,
      },
      isVisible: row.is_active,
    });
  };

  const openDraftPreview = () => {
    setPreviewData({
      item: {
        id: editingItem?.id ?? "draft-preview",
        quote:
          formState.quote.trim() ||
          "Your testimonial quote preview will appear here...",
        authorLabel: formState.author_label.trim() || "Student or Parent Name",
        instrument: formState.instrument.trim() || "Instrument",
        relationship: formState.relationship.trim() || undefined,
        avatarUrl: activeAvatarPreview ?? undefined,
      },
      isVisible: formState.is_active,
    });
  };

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Student Voices"
        title="Testimonials Management"
        description="Curate, preview, publish, and organize student and parent testimonials displayed in the Samson homepage carousel."
        actions={
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={unconfigured || schemaMissing}
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Add Testimonial
          </Button>
        }
      />

      {initialError ? (
        <ErrorBanner
          message={initialError}
          onRetry={() => router.refresh()}
        />
      ) : null}

      {/* Dashboard Statistics */}
      <section aria-label="Testimonials summary metrics">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <StatCard
            label="Total Testimonials"
            value={unconfigured || schemaMissing ? null : totalCount}
            sublabel="Total reviews recorded"
            icon={Quote}
          />
          <StatCard
            label="Published Testimonials"
            value={unconfigured || schemaMissing ? null : publishedCount}
            sublabel="Live on public Samson website"
            icon={CheckCircle2}
          />
          <StatCard
            label="Unpublished / Drafts"
            value={unconfigured || schemaMissing ? null : unpublishedCount}
            sublabel="Hidden from public visitors"
            icon={FileEdit}
          />
        </div>
      </section>

      {/* Search, Instrument Filter, Publication Filter & Sort */}
      <div className="surface-card p-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student or parent name..."
              aria-label="Search testimonials by student or parent name"
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="testimonial-instrument-filter"
              className="sr-only"
            >
              Filter testimonials by instrument
            </label>
            <select
              id="testimonial-instrument-filter"
              value={instrumentFilter}
              onChange={(e) => setInstrumentFilter(e.target.value)}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
            >
              <option value="all">All Instruments</option>
              {instrumentFilterOptions.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
              {initialTestimonials.some((t) => !t.instrument?.trim()) ? (
                <option value="Unassigned">Unassigned</option>
              ) : null}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="testimonial-sort" className="sr-only">
              Sort testimonials
            </label>
            <select
              id="testimonial-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
            >
              <option value="newest">Sort: Newest first</option>
              <option value="oldest">Sort: Oldest first</option>
              <option value="order">Sort: Display order</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-sand/70 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "published", "unpublished"] as const).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-navy text-cream shadow-soft"
                      : "border border-sand bg-cream text-deep-navy hover:bg-beige",
                  )}
                >
                  {tab === "all"
                    ? `All (${totalCount})`
                    : tab === "published"
                      ? `Published (${publishedCount})`
                      : `Unpublished (${unpublishedCount})`}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Testimonials layout view"
            className="hidden items-center rounded-full border border-sand bg-beige/55 p-0.5 sm:inline-flex"
          >
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table layout"
              aria-pressed={viewMode === "table"}
              className={cn(
                "inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors",
                viewMode === "table"
                  ? "bg-navy text-cream"
                  : "text-deep-navy hover:bg-beige",
              )}
            >
              <List aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Card layout"
              aria-pressed={viewMode === "cards"}
              className={cn(
                "inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors",
                viewMode === "cards"
                  ? "bg-navy text-cream"
                  : "text-deep-navy hover:bg-beige",
              )}
            >
              <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State or Table / Cards (never masquerade load errors as empty) */}
      {initialError && initialTestimonials.length === 0 ? null : filteredTestimonials.length === 0 ? (
        <EmptyState
          icon={Quote}
          title={
            initialTestimonials.length === 0
              ? "Student stories will appear here soon."
              : "No results found."
          }
          description={
            initialTestimonials.length === 0
              ? "Add your first verified student or parent testimonial to showcase real voices on the homepage."
              : "Try adjusting your search or filters."
          }
          action={
            initialTestimonials.length === 0 &&
              !unconfigured &&
              !schemaMissing ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openCreateModal}
              >
                Add First Testimonial
              </Button>
            ) : initialTestimonials.length > 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setInstrumentFilter("all");
                  setStatusFilter("all");
                }}
              >
                Reset Filters
              </Button>
            ) : null
          }
        />
      ) : viewMode === "table" ? (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand bg-beige/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                  <th className="px-4 py-3.5">Student / Parent Name</th>
                  <th className="px-4 py-3.5">Testimonial Preview</th>
                  <th className="px-4 py-3.5">Instrument</th>
                  <th className="px-4 py-3.5">Publication Status</th>
                  <th className="px-4 py-3.5">Last Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {filteredTestimonials.map((item) => {
                  const updatedLabel = item.updated_at || item.created_at;
                  return (
                    <tr key={item.id} className="hover:bg-beige/30">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          {item.avatar_url ? (
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-sand bg-beige">
                              <Image
                                src={item.avatar_url}
                                alt={item.author_label}
                                fill
                                unoptimized={
                                  !isNextImageConfiguredSrc(item.avatar_url)
                                }
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sand bg-beige/70 text-xs font-semibold text-brown"
                            >
                              {item.author_label.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-deep-navy">
                              {item.author_label}
                            </p>
                            {item.relationship ? (
                              <p className="text-[11px] text-muted">
                                {item.relationship}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-sm px-4 py-4 text-xs leading-relaxed text-muted">
                        <p className="line-clamp-2 italic">
                          &ldquo;{item.quote}&rdquo;
                        </p>
                      </td>

                      <td className="px-4 py-4 text-xs font-medium text-deep-navy">
                        {item.instrument}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge
                          tone={item.is_active ? "active" : "inactive"}
                          label={item.is_active ? "Published" : "Unpublished"}
                        />
                      </td>

                      <td className="px-4 py-4 text-xs text-muted whitespace-nowrap">
                        {updatedLabel ? formatDate(updatedLabel) : "—"}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openRowPreview(item)}
                            title="Preview on website"
                            aria-label={`Preview testimonial from ${item.author_label}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:border-tan hover:bg-beige"
                          >
                            <MonitorPlay
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleToggle(item)}
                            title={item.is_active ? "Unpublish" : "Publish"}
                            aria-label={
                              item.is_active
                                ? `Unpublish testimonial from ${item.author_label}`
                                : `Publish testimonial from ${item.author_label}`
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:border-tan hover:bg-beige disabled:opacity-50"
                          >
                            {item.is_active ? (
                              <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
                            ) : (
                              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openEditModal(item)}
                            title="Edit testimonial"
                            aria-label={`Edit testimonial from ${item.author_label}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:border-tan hover:bg-beige disabled:opacity-50"
                          >
                            <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(item)}
                            title="Delete testimonial"
                            aria-label={`Delete testimonial from ${item.author_label}`}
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
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredTestimonials.map((item) => {
            const updatedLabel = item.updated_at || item.created_at;
            return (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between gap-4 p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brown">
                      {item.instrument}
                    </span>
                    <StatusBadge
                      tone={item.is_active ? "active" : "inactive"}
                      label={item.is_active ? "Published" : "Unpublished"}
                    />
                  </div>

                  <blockquote className="font-serif text-xl italic leading-snug text-deep-navy">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                  <div className="flex items-center gap-2.5">
                    {item.avatar_url ? (
                      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-sand bg-beige">
                        <Image
                          src={item.avatar_url}
                          alt={item.author_label}
                          fill
                          unoptimized={!isNextImageConfiguredSrc(item.avatar_url)}
                          sizes="32px"
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <div>
                      <p className="text-xs font-medium text-deep-navy">
                        {item.author_label}
                        {item.relationship ? ` · ${item.relationship}` : ""}
                      </p>
                      <p className="text-[11px] text-muted">
                        Updated {updatedLabel ? formatDate(updatedLabel) : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openRowPreview(item)}
                      title="Preview on website"
                      aria-label={`Preview testimonial from ${item.author_label}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige"
                    >
                      <MonitorPlay aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggle(item)}
                      title={item.is_active ? "Unpublish" : "Publish"}
                      aria-label={
                        item.is_active
                          ? `Unpublish testimonial from ${item.author_label}`
                          : `Publish testimonial from ${item.author_label}`
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige disabled:opacity-50"
                    >
                      {item.is_active ? (
                        <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
                      ) : (
                        <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditModal(item)}
                      title="Edit testimonial"
                      aria-label={`Edit testimonial from ${item.author_label}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige disabled:opacity-50"
                    >
                      <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteTarget(item)}
                      title="Delete testimonial"
                      aria-label={`Delete testimonial from ${item.author_label}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error transition-colors hover:border-error/45 hover:bg-error/10 disabled:opacity-50"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Testimonial Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={
          editingItem
            ? `Edit Testimonial — ${editingItem.author_label}`
            : "Add New Testimonial"
        }
        description="Complete student/parent details, testimonial text, optional profile portrait, and publication preferences."
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitTestimonialForm(formState.is_active);
          }}
          className="space-y-6"
        >
          {formError ? (
            <ErrorBanner title="Validation or Upload Error" message={formError} />
          ) : null}

          {/* 1. Student/Parent Information */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              1. Student / Parent Information
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input
                  label="Student or Parent Name"
                  required
                  value={formState.author_label}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      author_label: e.target.value,
                    }))
                  }
                  placeholder="e.g., Meera Krishnan"
                />
              </div>

              <div>
                <label
                  htmlFor="testimonial-relationship"
                  className="mb-1.5 block text-sm font-medium text-deep-navy"
                >
                  Relationship
                </label>
                <select
                  id="testimonial-relationship"
                  value={formState.relationship}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      relationship: e.target.value,
                    }))
                  }
                  className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
                >
                  <option value="">Not specified</option>
                  {TESTIMONIAL_RELATIONSHIPS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Instrument Associated with Student"
                required
                value={formState.instrument}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instrument: e.target.value,
                  }))
                }
                placeholder="e.g., Piano, Acoustic Guitar, Vocals"
              />

              <Input
                label="Display Order"
                type="number"
                min={0}
                max={999}
                value={formState.display_order}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    display_order: e.target.value,
                  }))
                }
              />
            </div>
          </fieldset>

          {/* 2. Testimonial Content */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              2. Testimonial Content
            </legend>

            <div>
              <label
                htmlFor="testimonial-quote"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Testimonial Body
              </label>
              <textarea
                id="testimonial-quote"
                required
                rows={4}
                value={formState.quote}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, quote: e.target.value }))
                }
                placeholder="Write the student or parent testimonial..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>

            <div className="space-y-3 rounded-[12px] border border-sand bg-beige/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-deep-navy">
                    Optional Student / Parent Profile Image
                  </p>
                  <p className="text-xs text-muted">
                    Stored in Supabase Storage. Preview updates immediately before
                    saving.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleStageAvatar}
                    className="hidden"
                  />

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      activeAvatarPreview ? (
                        <RefreshCw className="h-3.5 w-3.5" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {activeAvatarPreview ? "Replace Image" : "Upload Image"}
                  </Button>

                  {activeAvatarPreview ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveAvatar}
                      className="text-error hover:bg-error/10"
                    >
                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              {activeAvatarPreview ? (
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 overflow-hidden rounded-full border border-tan/55 bg-cream">
                    <Image
                      src={activeAvatarPreview}
                      alt="Profile portrait preview"
                      fill
                      unoptimized={
                        Boolean(stagedAvatar) ||
                        !isNextImageConfiguredSrc(activeAvatarPreview)
                      }
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <span className="text-xs text-muted">
                    {stagedAvatar
                      ? `Pending upload: ${stagedAvatar.file.name}`
                      : "Profile image attached"}
                  </span>
                </div>
              ) : null}

              <Input
                value={formState.avatar_url}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    avatar_url: e.target.value,
                  }))
                }
                placeholder="Or paste an image URL / path (optional)"
                aria-label="Profile image URL"
              />
            </div>
          </fieldset>

          {/* 3. Publication Settings */}
          <fieldset className="rounded-[12px] border border-sand bg-beige/40 p-4 space-y-3">
            <legend className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              3. Publication Settings
            </legend>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-deep-navy">
                <input
                  type="checkbox"
                  checked={formState.is_active}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      is_active: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-navy"
                />
                <span>
                  Published on Samson public website (uncheck to keep unpublished)
                </span>
              </label>

              <StatusBadge
                tone={formState.is_active ? "active" : "inactive"}
                label={formState.is_active ? "Will Publish" : "Unpublished Draft"}
              />
            </div>
          </fieldset>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<MonitorPlay className="h-4 w-4" />}
              onClick={openDraftPreview}
            >
              Preview Testimonial
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isPending || isUploading}
                onClick={closeModal}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isPending || isUploading}
                onClick={() => void submitTestimonialForm(false)}
              >
                Save as Draft
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isPending || isUploading}
              >
                {editingItem
                  ? "Save Changes"
                  : formState.is_active
                    ? "Publish Testimonial"
                    : "Save Testimonial"}
              </Button>
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Public Website Testimonial Carousel Preview */}
      <AdminModal
        isOpen={Boolean(previewData)}
        onClose={() => setPreviewData(null)}
        title="Public Testimonial Preview"
        description="Exact rendering inside the Samson homepage TestimonialsCarousel."
        size="lg"
      >
        {previewData ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-[10px] border border-sand bg-beige/45 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-deep-navy">Status:</span>
              <StatusBadge
                tone={previewData.isVisible ? "active" : "inactive"}
                label={
                  previewData.isVisible
                    ? "Published on Public Website"
                    : "Unpublished (Hidden from Public Visitors)"
                }
              />
            </div>

            <div className="rounded-[14px] border border-sand academy-surface-beige p-5 sm:p-8">
              <TestimonialsCarousel items={[previewData.item]} />
            </div>
          </div>
        ) : null}
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete testimonial from "${deleteTarget?.author_label ?? ""}"?`}
        description={`This permanently removes "${deleteTarget?.author_label ?? "this testimonial"}" (${deleteTarget?.instrument ?? ""}) and any uploaded profile portrait from Supabase.`}
        confirmLabel="Delete Testimonial"
        isLoading={isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
