"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileEdit,
  ImagePlus,
  LayoutGrid,
  List,
  MonitorPlay,
  Music2,
  Plus,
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
import {
  ClassCard,
  type ClassCardItem,
} from "@/components/sections/class-card";
import { Button, Input } from "@/components/ui";
import {
  createMusicClassAction,
  deleteMusicClassAction,
  toggleMusicClassActiveAction,
  updateMusicClassAction,
} from "@/lib/admin/actions";
import {
  CLASS_ENROLLMENT_STATUSES,
  type ClassEnrollmentStatus,
} from "@/lib/schemas/admin";
import type { MusicClassRow } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

export interface ClassesManagerProps {
  initialClasses: MusicClassRow[];
  leadCountByClass: Record<string, number>;
  extendedSchemaMissing: boolean;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

interface StagedImageFile {
  file: File;
  previewUrl: string;
}

interface ClassFormState {
  name: string;
  short_description: string;
  description: string;
  instrument_name: string;
  instrument_description: string;
  instrument_image: string;
  instrument_info: string;
  category: string;
  instructor_name: string;
  duration: string;
  schedule: string;
  pricing: string;
  enrollment_status: ClassEnrollmentStatus;
  images: string[];
  display_order: string;
  is_active: boolean;
}

type SortOrder = "newest" | "oldest" | "order";

const ENROLLMENT_LABELS: Record<ClassEnrollmentStatus, string> = {
  open: "Open for Enrollment",
  waitlist: "Waitlist Only",
  full: "Batch Full",
  closed: "Enrollment Closed",
};

const EMPTY_FORM: ClassFormState = {
  name: "",
  short_description: "",
  description: "",
  instrument_name: "",
  instrument_description: "",
  instrument_image: "",
  instrument_info: "",
  category: "",
  instructor_name: "",
  duration: "",
  schedule: "",
  pricing: "",
  enrollment_status: "open",
  images: [],
  display_order: "0",
  is_active: true,
};

function normalizeEnrollmentStatus(
  raw: string | null | undefined,
): ClassEnrollmentStatus {
  if (
    raw === "open" ||
    raw === "waitlist" ||
    raw === "full" ||
    raw === "closed"
  ) {
    return raw;
  }
  return "open";
}

function classRowToForm(row: MusicClassRow): ClassFormState {
  return {
    name: row.name,
    short_description: row.short_description ?? "",
    description: row.description ?? "",
    instrument_name: row.instrument_name ?? "",
    instrument_description: row.instrument_description ?? "",
    instrument_image: row.instrument_image ?? "",
    instrument_info: row.instrument_info ?? "",
    category: row.category ?? "",
    instructor_name: row.instructor_name ?? "",
    duration: row.duration ?? "",
    schedule: row.schedule ?? "",
    pricing: row.pricing ?? "",
    enrollment_status: normalizeEnrollmentStatus(row.enrollment_status),
    images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
    display_order: String(row.display_order ?? 0),
    is_active: row.is_active,
  };
}

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

function validateSelectedImageFile(file: File): string | null {
  const allowed = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ]);
  if (!allowed.has(file.type)) {
    return "Please choose a JPG, PNG, WebP, or AVIF image.";
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return "Image file size must be under 5 MB.";
  }
  return null;
}

async function uploadImageToStorage(
  file: File,
  folder: "classes" | "instruments",
): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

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
    throw new Error(payload?.error ?? "Unable to upload image to Supabase Storage.");
  }

  return payload.url;
}

export function ClassesManager({
  initialClasses,
  leadCountByClass,
  initialError,
  schemaMissing,
  unconfigured,
}: ClassesManagerProps) {
  const router = useRouter();
  const classFileInputRef = useRef<HTMLInputElement>(null);
  const replaceClassFileInputRef = useRef<HTMLInputElement>(null);
  const instrumentFileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [instrumentFilter, setInstrumentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  const [editingItem, setEditingItem] = useState<MusicClassRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState<ClassFormState>(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [stagedClassImages, setStagedClassImages] = useState<StagedImageFile[]>(
    [],
  );
  const [stagedInstrumentImage, setStagedInstrumentImage] =
    useState<StagedImageFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [previewItem, setPreviewItem] = useState<{
    card: ClassCardItem;
    isVisible: boolean;
  } | null>(null);
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop",
  );

  const [deleteTarget, setDeleteTarget] = useState<MusicClassRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalCount = initialClasses.length;
  const publishedCount = useMemo(
    () => initialClasses.filter((c) => c.is_active).length,
    [initialClasses],
  );
  const draftCount = totalCount - publishedCount;

  const instrumentFilterOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of initialClasses) {
      const inst = item.instrument_name?.trim();
      if (inst) set.add(inst);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [initialClasses]);

  const filteredClasses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = initialClasses.filter((item) => {
      if (statusFilter === "published" && !item.is_active) return false;
      if (statusFilter === "draft" && item.is_active) return false;

      if (instrumentFilter !== "all") {
        const inst = item.instrument_name?.trim() || "Unassigned";
        if (inst !== instrumentFilter) return false;
      }

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.short_description ?? "").toLowerCase().includes(query) ||
        (item.instrument_name ?? "").toLowerCase().includes(query)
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
    initialClasses,
    searchQuery,
    instrumentFilter,
    statusFilter,
    sortOrder,
  ]);

  const clearStagedPreviews = () => {
    for (const staged of stagedClassImages) {
      URL.revokeObjectURL(staged.previewUrl);
    }
    if (stagedInstrumentImage) {
      URL.revokeObjectURL(stagedInstrumentImage.previewUrl);
    }
    setStagedClassImages([]);
    setStagedInstrumentImage(null);
  };

  useEffect(() => {
    return () => {
      for (const staged of stagedClassImages) {
        URL.revokeObjectURL(staged.previewUrl);
      }
      if (stagedInstrumentImage) {
        URL.revokeObjectURL(stagedInstrumentImage.previewUrl);
      }
    };
  }, [stagedClassImages, stagedInstrumentImage]);

  const closeModal = () => {
    if (isPending || isUploading) return;
    clearStagedPreviews();
    setIsModalOpen(false);
  };

  const openCreateModal = () => {
    clearStagedPreviews();
    setEditingItem(null);
    setFormState({
      ...EMPTY_FORM,
      display_order: String(initialClasses.length),
    });
    setImageUrlInput("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: MusicClassRow) => {
    clearStagedPreviews();
    setEditingItem(item);
    setFormState(classRowToForm(item));
    setImageUrlInput("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleStageClassImages = (
    event: React.ChangeEvent<HTMLInputElement>,
    replacePrimary = false,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateSelectedImageFile(file);
    if (validationError) {
      setFormError(validationError);
      toast.error(validationError);
      return;
    }

    setFormError(null);
    const previewUrl = URL.createObjectURL(file);

    if (replacePrimary) {
      // Replace the primary (index 0) image slot cleanly
      if (formState.images.length > 0) {
        setFormState((prev) => ({
          ...prev,
          images: prev.images.slice(1),
        }));
      }
      if (stagedClassImages.length > 0) {
        URL.revokeObjectURL(stagedClassImages[0].previewUrl);
        setStagedClassImages((prev) => [{ file, previewUrl }, ...prev.slice(1)]);
      } else {
        setStagedClassImages((prev) => [{ file, previewUrl }, ...prev]);
      }
      return;
    }

    if (formState.images.length + stagedClassImages.length >= 8) {
      URL.revokeObjectURL(previewUrl);
      toast.error("Maximum of 8 images per class.");
      return;
    }

    setStagedClassImages((prev) => [...prev, { file, previewUrl }]);
  };

  const handleStageInstrumentImage = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateSelectedImageFile(file);
    if (validationError) {
      setFormError(validationError);
      toast.error(validationError);
      return;
    }

    setFormError(null);
    if (stagedInstrumentImage) {
      URL.revokeObjectURL(stagedInstrumentImage.previewUrl);
    }
    setStagedInstrumentImage({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  };

  const handleRemoveSavedClassImage = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  };

  const handleRemoveStagedClassImage = (index: number) => {
    const target = stagedClassImages[index];
    if (target) URL.revokeObjectURL(target.previewUrl);
    setStagedClassImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveInstrumentImage = () => {
    if (stagedInstrumentImage) {
      URL.revokeObjectURL(stagedInstrumentImage.previewUrl);
      setStagedInstrumentImage(null);
    }
    setFormState((prev) => ({ ...prev, instrument_image: "" }));
  };

  const handleAddImageUrl = () => {
    const candidate = imageUrlInput.trim();
    if (!candidate) return;
    if (formState.images.length + stagedClassImages.length >= 8) {
      toast.error("Maximum of 8 images per class.");
      return;
    }
    setFormState((prev) => ({
      ...prev,
      images: prev.images.includes(candidate)
        ? prev.images
        : [...prev.images, candidate],
    }));
    setImageUrlInput("");
  };

  const submitClassForm = async (publishState: boolean) => {
    setFormError(null);
    setIsUploading(true);

    let uploadedClassUrls: string[] = [];
    let uploadedInstrumentUrl = formState.instrument_image;

    try {
      if (stagedClassImages.length > 0) {
        uploadedClassUrls = await Promise.all(
          stagedClassImages.map((item) =>
            uploadImageToStorage(item.file, "classes"),
          ),
        );
      }

      if (stagedInstrumentImage) {
        uploadedInstrumentUrl = await uploadImageToStorage(
          stagedInstrumentImage.file,
          "instruments",
        );
      }
    } catch (uploadErr) {
      const msg =
        uploadErr instanceof Error
          ? uploadErr.message
          : "Failed to upload selected image(s) to Supabase Storage.";
      setFormError(msg);
      toast.error(msg);
      setIsUploading(false);
      return;
    }

    setIsUploading(false);

    const payload = {
      name: formState.name,
      short_description: formState.short_description,
      description: formState.description,
      instrument_name: formState.instrument_name,
      instrument_description: formState.instrument_description,
      instrument_image: uploadedInstrumentUrl,
      instrument_info: formState.instrument_info,
      category: formState.category,
      instructor_name: formState.instructor_name,
      duration: formState.duration,
      schedule: formState.schedule,
      pricing: formState.pricing,
      enrollment_status: formState.enrollment_status,
      images: [...uploadedClassUrls, ...formState.images].slice(0, 8),
      display_order: Number(formState.display_order || 0),
      is_active: publishState,
    };

    startTransition(async () => {
      const result = editingItem
        ? await updateMusicClassAction(editingItem.id, payload)
        : await createMusicClassAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save class.");
        return;
      }

      toast.success(result.message ?? "Saved.");
      clearStagedPreviews();
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleToggleActive = (item: MusicClassRow) => {
    startTransition(async () => {
      const result = await toggleMusicClassActiveAction(
        item.id,
        !item.is_active,
      );
      if (!result.ok) {
        toast.error(result.error ?? "Unable to update publication status.");
        return;
      }
      toast.success(result.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteMusicClassAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to delete class.");
        return;
      }
      toast.success(result.message ?? "Class deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const openRowPreview = (row: MusicClassRow) => {
    setPreviewItem({
      card: {
        id: row.id,
        name: row.name,
        shortDescription: row.short_description?.trim() || undefined,
        description: row.description ?? "",
        images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
        category: row.category?.trim() || undefined,
        instructorName: row.instructor_name?.trim() || undefined,
        instrumentName: row.instrument_name?.trim() || undefined,
        instrumentDescription: row.instrument_description?.trim() || undefined,
        instrumentImage: row.instrument_image?.trim() || undefined,
        instrumentInfo: row.instrument_info?.trim() || undefined,
        duration: row.duration?.trim() || undefined,
        schedule: row.schedule?.trim() || undefined,
        pricing: row.pricing?.trim() || undefined,
        enrollmentStatus: normalizeEnrollmentStatus(row.enrollment_status),
      },
      isVisible: row.is_active,
    });
  };

  const openDraftPreview = () => {
    const previewImages = [
      ...stagedClassImages.map((s) => s.previewUrl),
      ...formState.images,
    ];
    const previewInstImg =
      stagedInstrumentImage?.previewUrl || formState.instrument_image || undefined;

    setPreviewItem({
      card: {
        id: editingItem?.id ?? "draft-preview",
        name: formState.name || "Untitled Class",
        shortDescription: formState.short_description.trim() || undefined,
        description: formState.description,
        images: previewImages,
        category: formState.category.trim() || undefined,
        instructorName: formState.instructor_name.trim() || undefined,
        instrumentName: formState.instrument_name.trim() || undefined,
        instrumentDescription: formState.instrument_description.trim() || undefined,
        instrumentImage: previewInstImg,
        instrumentInfo: formState.instrument_info.trim() || undefined,
        duration: formState.duration.trim() || undefined,
        schedule: formState.schedule.trim() || undefined,
        pricing: formState.pricing.trim() || undefined,
        enrollmentStatus: formState.enrollment_status,
      },
      isVisible: formState.is_active,
    });
  };

  const deleteLeadCount = deleteTarget
    ? leadCountByClass[deleteTarget.name.trim().toLowerCase()] ?? 0
    : 0;

  const combinedClassPreviews = [
    ...stagedClassImages.map((s, idx) => ({
      src: s.previewUrl,
      isStaged: true,
      stagedIdx: idx,
      savedIdx: -1,
    })),
    ...formState.images.map((src, idx) => ({
      src,
      isStaged: false,
      stagedIdx: -1,
      savedIdx: idx,
    })),
  ];

  const activeInstrumentPreview =
    stagedInstrumentImage?.previewUrl || formState.instrument_image || null;

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Class Management"
        title="Class Management"
        description="Manage published classes, drafts, class imagery, and instrument details synced directly with the Samson website."
        actions={
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={unconfigured}
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Add Class
          </Button>
        }
      />

      {initialError ? (
        <ErrorBanner
          message={initialError}
          onRetry={() => router.refresh()}
        />
      ) : null}

      {/* Class Management Summary KPI Cards */}
      <section aria-label="Class management summary metrics">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <StatCard
            label="Total Classes"
            value={unconfigured || schemaMissing ? null : totalCount}
            sublabel="Published & draft classes"
            icon={Music2}
          />
          <StatCard
            label="Published Classes"
            value={unconfigured || schemaMissing ? null : publishedCount}
            sublabel="Visible in public Our Classes section"
            icon={CheckCircle2}
          />
          <StatCard
            label="Draft / Unpublished"
            value={unconfigured || schemaMissing ? null : draftCount}
            sublabel="Hidden from visitors until published"
            icon={FileEdit}
          />
        </div>
      </section>

      {/* Search, Instrument Filter, Publication Status Filter & Sort */}
      <div className="surface-card p-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search classes by title..."
              aria-label="Search classes by title"
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="class-instrument-filter" className="sr-only">
              Filter by instrument
            </label>
            <select
              id="class-instrument-filter"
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
              {initialClasses.some((c) => !c.instrument_name?.trim()) ? (
                <option value="Unassigned">Unassigned</option>
              ) : null}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="class-sort-order" className="sr-only">
              Sort classes
            </label>
            <select
              id="class-sort-order"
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
            {(["all", "published", "draft"] as const).map((tab) => {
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
                      : `Draft / Unpublished (${draftCount})`}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Class layout view"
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
      {initialError && initialClasses.length === 0 ? null : filteredClasses.length === 0 ? (
        <EmptyState
          icon={Music2}
          title={
            initialClasses.length === 0
              ? "No classes available yet."
              : "No results found."
          }
          description={
            initialClasses.length === 0
              ? "Add your first class to publish courses and instruments on the Samson website."
              : "Try adjusting your search or filters."
          }
          action={
            initialClasses.length === 0 && !unconfigured ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openCreateModal}
              >
                Add First Class
              </Button>
            ) : initialClasses.length > 0 ? (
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
            <table className="w-full min-w-[880px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand bg-beige/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                  <th className="px-4 py-3.5">Thumbnail &amp; Class Title</th>
                  <th className="px-4 py-3.5">Short Description</th>
                  <th className="px-4 py-3.5">Instrument</th>
                  <th className="px-4 py-3.5">Publication Status</th>
                  <th className="px-4 py-3.5">Last Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {filteredClasses.map((item) => {
                  const thumb = item.images?.[0] || item.instrument_image || null;
                  const shortText =
                    item.short_description?.trim() ||
                    item.description?.trim() ||
                    "No summary provided.";
                  const updatedLabel = item.updated_at || item.created_at;

                  return (
                    <tr key={item.id} className="hover:bg-beige/30">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[8px] border border-sand bg-beige">
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={item.name}
                                fill
                                unoptimized={!isNextImageConfiguredSrc(thumb)}
                                sizes="64px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-brown/60">
                                <Music2 aria-hidden="true" className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-deep-navy truncate max-w-[220px]">
                              {item.name}
                            </p>
                            {item.category ? (
                              <p className="text-[11px] text-muted truncate max-w-[220px]">
                                {item.category}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-xs px-4 py-4 text-xs leading-relaxed text-muted">
                        <p className="line-clamp-2">{shortText}</p>
                      </td>

                      <td className="px-4 py-4 text-xs font-medium text-deep-navy">
                        {item.instrument_name?.trim() || "Unassigned"}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge
                          tone={item.is_active ? "active" : "inactive"}
                          label={item.is_active ? "Published" : "Draft"}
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
                            title="Preview on public website"
                            aria-label={`Preview ${item.name}`}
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
                            onClick={() => handleToggleActive(item)}
                            title={
                              item.is_active ? "Unpublish (Draft)" : "Publish"
                            }
                            aria-label={
                              item.is_active
                                ? `Unpublish ${item.name}`
                                : `Publish ${item.name}`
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
                            title="Edit class"
                            aria-label={`Edit ${item.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:border-tan hover:bg-beige disabled:opacity-50"
                          >
                            <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(item)}
                            title="Delete class"
                            aria-label={`Delete ${item.name}`}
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
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredClasses.map((item) => {
            const thumb = item.images?.[0] || item.instrument_image || null;
            const shortText =
              item.short_description?.trim() ||
              item.description?.trim() ||
              "No summary provided.";
            const updatedLabel = item.updated_at || item.created_at;

            return (
              <article
                key={item.id}
                className="surface-card flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/9] bg-beige">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt={item.name}
                      fill
                      unoptimized={!isNextImageConfiguredSrc(thumb)}
                      sizes="(min-width: 1280px) 30vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-brown/50">
                      <Music2 aria-hidden="true" className="h-9 w-9" />
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <StatusBadge
                      tone={item.is_active ? "active" : "inactive"}
                      label={item.is_active ? "Published" : "Draft"}
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                      {item.instrument_name?.trim() || "Unassigned"}
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-deep-navy">
                      {item.name}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted line-clamp-2">
                      {shortText}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                    <span className="text-[11px] text-muted">
                      Updated {updatedLabel ? formatDate(updatedLabel) : "—"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openRowPreview(item)}
                        title="Preview on public website"
                        aria-label={`Preview ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige"
                      >
                        <MonitorPlay aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(item)}
                        title={item.is_active ? "Unpublish (Draft)" : "Publish"}
                        aria-label={
                          item.is_active
                            ? `Unpublish ${item.name}`
                            : `Publish ${item.name}`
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
                        title="Edit class"
                        aria-label={`Edit ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige disabled:opacity-50"
                      >
                        <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setDeleteTarget(item)}
                        title="Delete class"
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error transition-colors hover:border-error/45 hover:bg-error/10 disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Class Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingItem ? `Edit "${editingItem.name}"` : "Add New Class"}
        description="Configure basic details, class imagery, instrument information, and publication status."
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitClassForm(formState.is_active);
          }}
          className="space-y-6"
        >
          {formError ? (
            <ErrorBanner title="Validation or Storage Notice" message={formError} />
          ) : null}

          {/* 1. Basic Information */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              1. Basic Information
            </legend>

            <Input
              label="Class Heading / Title"
              required
              value={formState.name}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., Classical & Contemporary Piano"
            />

            <div>
              <label
                htmlFor="class-short-description"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Short Description
              </label>
              <textarea
                id="class-short-description"
                required
                rows={2}
                value={formState.short_description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    short_description: e.target.value,
                  }))
                }
                placeholder="Brief one-sentence overview displayed on class cards..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>

            <div>
              <label
                htmlFor="class-description"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Class Description
              </label>
              <textarea
                id="class-description"
                required
                rows={4}
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Full curriculum objectives, technique coverage, and student outcomes..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>
          </fieldset>

          {/* 2. Class Images */}
          <fieldset className="space-y-3 rounded-[12px] border border-sand bg-beige/35 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              2. Class Images
            </legend>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted">
                Preview chosen images immediately before saving. Replaced or
                removed storage images are cleaned up safely.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={classFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleStageClassImages(e, false)}
                  className="hidden"
                />
                <input
                  ref={replaceClassFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleStageClassImages(e, true)}
                  className="hidden"
                />

                {combinedClassPreviews.length > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => replaceClassFileInputRef.current?.click()}
                  >
                    Replace Thumbnail
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={combinedClassPreviews.length >= 8}
                  leftIcon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => classFileInputRef.current?.click()}
                >
                  Upload Image
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="/images/classes/class-piano.webp or https://..."
                aria-label="Or attach image URL"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                onClick={handleAddImageUrl}
                className="shrink-0 sm:h-[42px]"
              >
                Add URL
              </Button>
            </div>

            {combinedClassPreviews.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
                {combinedClassPreviews.map((img, idx) => (
                  <div
                    key={`${img.src}-${idx}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-sand bg-cream"
                  >
                    <Image
                      src={img.src}
                      alt={`Class thumbnail ${idx + 1}`}
                      fill
                      unoptimized={
                        img.isStaged || !isNextImageConfiguredSrc(img.src)
                      }
                      sizes="150px"
                      className="object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-[#0C1629]/80 px-1.5 py-0.5 text-[10px] font-medium text-[#FAF6EE]">
                      {idx === 0
                        ? img.isStaged
                          ? "Thumbnail (Pending)"
                          : "Thumbnail"
                        : img.isStaged
                          ? "Pending Upload"
                          : `Slide ${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        img.isStaged
                          ? handleRemoveStagedClassImage(img.stagedIdx)
                          : handleRemoveSavedClassImage(img.savedIdx)
                      }
                      aria-label={`Remove class image ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#0C1629]/80 text-[#FAF6EE] hover:bg-error"
                    >
                      <X aria-hidden="true" className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs italic text-muted">
                No class thumbnail selected yet.
              </p>
            )}
          </fieldset>

          {/* 3. Instrument Details */}
          <fieldset className="space-y-4 rounded-[12px] border border-sand bg-beige/25 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              3. Instrument Details
            </legend>

            <Input
              label="Instrument Name"
              required
              value={formState.instrument_name}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  instrument_name: e.target.value,
                }))
              }
              placeholder="e.g., Acoustic Grand Piano"
            />

            <div>
              <label
                htmlFor="instrument-description"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Instrument Description
              </label>
              <textarea
                id="instrument-description"
                rows={3}
                value={formState.instrument_description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instrument_description: e.target.value,
                  }))
                }
                placeholder="Describe instrument focus, posture/tone fundamentals, or studio instruments available..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium text-deep-navy">
                  Instrument Image (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={instrumentFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleStageInstrumentImage}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      activeInstrumentPreview ? (
                        <RefreshCw className="h-3.5 w-3.5" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => instrumentFileInputRef.current?.click()}
                  >
                    {activeInstrumentPreview
                      ? "Replace Instrument Image"
                      : "Upload Instrument Image"}
                  </Button>

                  {activeInstrumentPreview ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveInstrumentImage}
                      className="text-error hover:bg-error/10"
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>

              {activeInstrumentPreview ? (
                <div className="relative h-28 w-44 overflow-hidden rounded-[10px] border border-sand bg-cream">
                  <Image
                    src={activeInstrumentPreview}
                    alt="Instrument preview"
                    fill
                    unoptimized={
                      Boolean(stagedInstrumentImage) ||
                      !isNextImageConfiguredSrc(activeInstrumentPreview)
                    }
                    sizes="176px"
                    className="object-cover"
                  />
                </div>
              ) : null}

              <Input
                value={formState.instrument_image}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instrument_image: e.target.value,
                  }))
                }
                placeholder="Or enter instrument image URL / path"
                aria-label="Instrument image URL"
              />
            </div>

            <div>
              <label
                htmlFor="instrument-info"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Additional Instrument Information
              </label>
              <textarea
                id="instrument-info"
                rows={2}
                value={formState.instrument_info}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instrument_info: e.target.value,
                  }))
                }
                placeholder="e.g., Grade exams supported (Trinity / ABRSM), beginner instrument guidance..."
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15"
              />
            </div>
          </fieldset>

          {/* Optional Curriculum & Schedule Metadata */}
          <details className="rounded-[12px] border border-sand bg-surface-elevated p-4">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              Optional Schedule, Category &amp; Pricing Metadata
            </summary>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Category Label"
                value={formState.category}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="e.g., Keyboard & Piano"
              />
              <Input
                label="Instructor Name"
                value={formState.instructor_name}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instructor_name: e.target.value,
                  }))
                }
                placeholder="Faculty member"
              />
              <Input
                label="Duration"
                value={formState.duration}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, duration: e.target.value }))
                }
                placeholder="e.g., 45–60 min · Weekly"
              />
              <Input
                label="Schedule"
                value={formState.schedule}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, schedule: e.target.value }))
                }
                placeholder="e.g., Tue–Sun · Flexible"
              />
              <Input
                label="Pricing"
                value={formState.pricing}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, pricing: e.target.value }))
                }
                placeholder="e.g., ₹3,500 / month"
              />
              <div>
                <label
                  htmlFor="class-enrollment"
                  className="mb-1.5 block text-sm font-medium text-deep-navy"
                >
                  Enrollment Status
                </label>
                <select
                  id="class-enrollment"
                  value={formState.enrollment_status}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      enrollment_status: e.target.value as ClassEnrollmentStatus,
                    }))
                  }
                  className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
                >
                  {CLASS_ENROLLMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ENROLLMENT_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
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
          </details>

          {/* 4. Publication Settings */}
          <fieldset className="rounded-[12px] border border-sand bg-beige/40 p-4 space-y-3">
            <legend className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-brown">
              4. Publication Settings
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
                  Published on public website (uncheck for Draft / Unpublished)
                </span>
              </label>

              <StatusBadge
                tone={formState.is_active ? "active" : "inactive"}
                label={formState.is_active ? "Will Publish" : "Draft Mode"}
              />
            </div>
          </fieldset>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<MonitorPlay className="h-4 w-4" />}
              onClick={openDraftPreview}
            >
              Preview Card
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
                onClick={() => void submitClassForm(false)}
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
                    ? "Publish Class"
                    : "Save Class"}
              </Button>
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Public Website Class Preview Modal */}
      <AdminModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title="Public Website Class Preview"
        description="Live rendering using the exact Samson homepage ClassCard component."
        size="lg"
      >
        {previewItem ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-sand bg-beige/45 px-3.5 py-2.5 text-xs">
              <StatusBadge
                tone={previewItem.isVisible ? "active" : "inactive"}
                label={
                  previewItem.isVisible
                    ? "Published on Public Website"
                    : "Draft (Hidden from Public Visitors)"
                }
              />

              <div className="inline-flex items-center gap-1 rounded-full border border-sand bg-surface-elevated p-0.5">
                {(["desktop", "mobile"] as const).map((bp) => (
                  <button
                    key={bp}
                    type="button"
                    onClick={() => setPreviewViewport(bp)}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium capitalize",
                      previewViewport === bp
                        ? "bg-navy text-cream"
                        : "text-deep-navy hover:bg-beige",
                    )}
                  >
                    {bp}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center rounded-[14px] border border-sand academy-surface-beige p-5 sm:p-8">
              <div
                className={cn(
                  "w-full transition-all duration-200",
                  previewViewport === "mobile"
                    ? "max-w-[340px]"
                    : "max-w-[400px]",
                )}
              >
                <ClassCard item={previewItem.card} index={0} />
              </div>
            </div>
          </div>
        ) : null}
      </AdminModal>

      {/* Safe Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name ?? ""}"?`}
        description={
          deleteLeadCount > 0
            ? `This permanently deletes "${deleteTarget?.name}" and its uploaded class/instrument media from Supabase Storage. Historical lead enquiries (${deleteLeadCount}) referencing this class remain safely preserved.`
            : `This permanently removes "${deleteTarget?.name ?? ""}" and its uploaded Supabase Storage media. Unpublish as Draft instead if you want to keep it for later.`
        }
        confirmLabel="Delete Permanently"
        isLoading={isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
