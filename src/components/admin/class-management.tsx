"use client";

import { useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Clapperboard,
  Edit3,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  Image as ImageIcon,
  ListChecks,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  StatusBadge,
} from "@/components/admin";
import {
  isNextImageConfiguredSrc,
  MediaPickerModal,
  uploadCmsFileToStorage,
} from "@/components/admin/cms/media-library-panel";
import { Button, Input } from "@/components/ui";
import {
  createGalleryItemAction,
  createStudioItemAction,
  deleteGalleryItemAction,
  deleteStudioItemAction,
  reorderGalleryItemsAction,
  toggleGalleryItemPublishAction,
  toggleStudioItemActiveAction,
  updateGalleryItemAction,
  updateStudioItemAction,
} from "@/lib/admin/actions";
import { siteConfig } from "@/lib/config/site";
import {
  classEventSchema,
  classPerformanceSchema,
} from "@/lib/schemas/admin";
import type {
  AdminClassManagementWorkspaceData,
  GalleryItemRow,
  MediaLibraryRow,
  StudioItemRow,
} from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";

export type ClassManagementTabId = "performance" | "events";

export interface ClassManagementProps {
  workspace: AdminClassManagementWorkspaceData;
  defaultTab?: ClassManagementTabId;
}

interface PerformanceFormState {
  title: string;
  subheading: string;
  description: string;
  media_type: "image" | "video_upload" | "youtube" | "instagram_reel";
  media_url: string;
  thumbnail_url: string;
  category: string;
  display_order: string;
  is_published: boolean;
}

const EMPTY_PERFORMANCE_FORM: PerformanceFormState = {
  title: "",
  subheading: "",
  description: "",
  media_type: "image",
  media_url: "",
  thumbnail_url: "",
  category: "",
  display_order: "0",
  is_published: true,
};

interface EventFormState {
  header: string;
  subheading: string;
  description: string;
  bullet_points: string[];
  images: string[];
  videos: string[];
  link: string;
  display_order: string;
  is_active: boolean;
}

const EMPTY_EVENT_FORM: EventFormState = {
  header: "",
  subheading: "",
  description: "",
  bullet_points: [],
  images: [],
  videos: [],
  link: "",
  display_order: "0",
  is_active: true,
};

function isVideoMediaUrl(url: string): boolean {
  const lower = url.toLowerCase().split("?")[0] ?? "";
  return (
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mov") ||
    lower.endsWith(".m4v")
  );
}

/* -------------------------------------------------------------------------- */
/*                           1. Performance Subsection                        */
/* -------------------------------------------------------------------------- */

function PerformancePanel({
  performances,
  error,
  schemaMissing,
  mediaLibrary,
  unconfigured,
}: {
  performances: GalleryItemRow[];
  error: string | null;
  schemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
}) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryItemRow | null>(null);
  const [form, setForm] = useState<PerformanceFormState>(EMPTY_PERFORMANCE_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [posterPickerOpen, setPosterPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItemRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const publishedVideosCount = performances.filter(
    (p) => p.is_published && p.media_type !== "image",
  ).length;

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setForm({
      ...EMPTY_PERFORMANCE_FORM,
      display_order: String(performances.length),
    });
    setIsModalOpen(true);
  };

  const openEdit = (item: GalleryItemRow) => {
    setEditing(item);
    setFormError(null);
    const resolvedType: PerformanceFormState["media_type"] =
      item.media_type === "video_upload" ||
      item.media_type === "youtube" ||
      item.media_type === "instagram_reel"
        ? item.media_type
        : "image";

    setForm({
      title: item.title,
      subheading: item.subheading ?? "",
      description: item.description ?? "",
      media_type: resolvedType,
      media_url: item.media_url,
      thumbnail_url: item.thumbnail_url ?? "",
      category: item.category ?? "",
      display_order: String(item.display_order),
      is_published: item.is_published,
    });
    setIsModalOpen(true);
  };

  const handleUploadMedia = async (
    event: React.ChangeEvent<HTMLInputElement>,
    target: "main" | "poster",
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsUploading(true);
    setFormError(null);
    try {
      const uploaded = await uploadCmsFileToStorage(file, "performances");
      if (target === "poster") {
        setForm((prev) => ({ ...prev, thumbnail_url: uploaded.url }));
        toast.success("Thumbnail image uploaded.");
      } else {
        setForm((prev) => ({
          ...prev,
          media_type: uploaded.mediaType === "video" ? "video_upload" : "image",
          media_url: uploaded.url,
          thumbnail_url:
            uploaded.mediaType === "image" ? uploaded.url : prev.thumbnail_url,
        }));
        toast.success(
          uploaded.mediaType === "video"
            ? "Performance video uploaded."
            : "Performance image uploaded.",
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to upload media file.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = classPerformanceSchema.safeParse({
      title: form.title,
      subheading: form.subheading,
      description: form.description,
      media_type: form.media_type,
      media_url: form.media_url,
      thumbnail_url: form.thumbnail_url,
      category: form.category,
      is_published: form.is_published,
      display_order: form.display_order,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please complete all required fields.",
      );
      return;
    }

    startTransition(async () => {
      const res = editing
        ? await updateGalleryItemAction(editing.id, parsed.data)
        : await createGalleryItemAction(parsed.data);

      if (!res.ok) {
        const msg = res.error ?? "Unable to save performance entry.";
        setFormError(msg);
        toast.error(msg);
        return;
      }

      toast.success(res.message ?? "Performance saved.");
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleTogglePublish = (item: GalleryItemRow) => {
    startTransition(async () => {
      const res = await toggleGalleryItemPublishAction(
        item.id,
        !item.is_published,
      );
      if (!res.ok) {
        toast.error(res.error ?? "Unable to change publication state.");
        return;
      }
      toast.success(res.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const swapIdx = direction === "up" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= performances.length) return;
    const ordered = [...performances];
    [ordered[index], ordered[swapIdx]] = [ordered[swapIdx], ordered[index]];

    startTransition(async () => {
      const res = await reorderGalleryItemsAction(ordered.map((p) => p.id));
      if (!res.ok) {
        toast.error(res.error ?? "Unable to save order.");
        return;
      }
      toast.success("Display order saved.");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteGalleryItemAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to delete performance.");
        return;
      }
      toast.success(res.message ?? "Performance deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Performance Showcase
          </h2>
          <p className="text-xs text-muted">
            Manage recital images and performance videos shown in the homepage{" "}
            <strong className="font-semibold text-deep-navy">
              Classes &amp; Performances
            </strong>{" "}
            section. Up to 3 performance videos render on the homepage, with{" "}
            <Link
              href={siteConfig.routes.classesShowcase}
              target="_blank"
              className="font-medium text-brown underline"
            >
              /classes
            </Link>{" "}
            for viewing all ({publishedVideosCount} published video
            {publishedVideosCount === 1 ? "" : "s"}).
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={unconfigured || schemaMissing}
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
        >
          Add Performance
        </Button>
      </div>

      {/* Error Notice prevents confusing failed fetch with Empty State */}
      {error ? (
        <ErrorBanner
          message={error}
          schemaMissing={schemaMissing}
          onRetry={() => router.refresh()}
        />
      ) : performances.length === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title="No media has been uploaded yet."
          description='Click "Add Performance" to publish student recitals, faculty showcases, or studio recordings with images or video.'
          action={
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={unconfigured || schemaMissing}
              onClick={openCreate}
            >
              Add First Performance
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {performances.map((item, idx) => {
            const isVideo = item.media_type !== "image";
            const previewSrc = item.thumbnail_url || (!isVideo ? item.media_url : "");
            return (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between gap-4 overflow-hidden p-4"
              >
                <div className="space-y-3">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px] border border-sand bg-[#0C1629]">
                    {previewSrc ? (
                      <Image
                        src={previewSrc}
                        alt={item.title}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(previewSrc)}
                        sizes="(min-width: 1280px) 30vw, 50vw"
                        className="object-cover"
                      />
                    ) : isVideo && item.media_type === "video_upload" ? (
                      <video
                        src={item.media_url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-tan">
                        <Film aria-hidden="true" className="h-8 w-8" />
                      </div>
                    )}

                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#0C1629]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                      {isVideo ? (
                        <Video aria-hidden="true" className="h-3 w-3 text-tan" />
                      ) : (
                        <ImageIcon aria-hidden="true" className="h-3 w-3 text-tan" />
                      )}
                      <span>{isVideo ? "Video" : "Image"}</span>
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {item.subheading ? (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                          {item.subheading}
                        </p>
                      ) : null}
                      <h3 className="truncate font-serif text-xl font-semibold text-deep-navy">
                        {item.title}
                      </h3>
                    </div>
                    <StatusBadge
                      tone={item.is_published ? "active" : "inactive"}
                    />
                  </div>

                  {item.description ? (
                    <p className="text-xs leading-relaxed text-muted line-clamp-2">
                      {item.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isPending || idx === 0}
                      onClick={() => handleMove(idx, "up")}
                      aria-label="Move earlier"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                    >
                      <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending || idx === performances.length - 1}
                      onClick={() => handleMove(idx, "down")}
                      aria-label="Move later"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                    >
                      <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleTogglePublish(item)}
                      aria-label={
                        item.is_published
                          ? `Move ${item.title} to draft`
                          : `Publish ${item.title}`
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      {item.is_published ? (
                        <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
                      ) : (
                        <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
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

      <AdminModal
        isOpen={isModalOpen}
        onClose={() => !isPending && !isUploading && setIsModalOpen(false)}
        title={editing ? "Edit Performance" : "Add Performance"}
        description="Upload a performance photo or video with its heading, optional subheading, and description."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <ErrorBanner title="Validation Error" message={formError} />
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Heading *"
              required
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g., Winter Conservatory Piano Recital"
            />
            <Input
              label="Subheading (Optional)"
              value={form.subheading}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subheading: e.target.value }))
              }
              placeholder="e.g., Classical & Jazz Soloists · Live Hall"
            />
          </div>

          <div>
            <label
              htmlFor="perf-description"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Description *
            </label>
            <textarea
              id="perf-description"
              rows={3}
              required
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe the performance repertoire, performers, and stage atmosphere..."
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-[12px] border border-sand bg-cream/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-deep-navy">
                  Media Upload (Required: Image or Video) *
                </p>
                <p className="text-xs text-muted">
                  Supports JPG, PNG, WebP, AVIF (max 5 MB) or MP4, WebM, MOV (max 50 MB).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige">
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{isUploading ? "Uploading..." : "Upload Image / Video"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                    disabled={isUploading}
                    onChange={(e) => handleUploadMedia(e, "main")}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige"
                >
                  <FolderOpen aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>

            {form.media_url ? (
              <div className="space-y-2">
                <div className="relative aspect-video w-full overflow-hidden rounded-[10px] border border-sand bg-[#0C1629]">
                  {form.media_type === "image" ? (
                    <Image
                      src={form.media_url}
                      alt={form.title || "Performance preview"}
                      fill
                      unoptimized={!isNextImageConfiguredSrc(form.media_url)}
                      sizes="(min-width: 768px) 680px, 100vw"
                      className="object-contain"
                    />
                  ) : (
                    <video
                      src={form.media_url}
                      poster={form.thumbnail_url || undefined}
                      controls
                      playsInline
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-[11px] text-muted max-w-[70%]">
                    {form.media_type === "image" ? "Image ready" : "Video ready"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        media_url: "",
                        thumbnail_url: "",
                      }))
                    }
                    className="cursor-pointer font-medium text-error hover:underline"
                  >
                    Remove Media
                  </button>
                </div>

                {form.media_type === "video_upload" ? (
                  <div className="flex flex-wrap items-center gap-2 border-t border-sand/60 pt-2.5">
                    <span className="text-xs font-medium text-deep-navy">
                      Optional Video Thumbnail:
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige">
                      <Upload aria-hidden="true" className="h-3 w-3" />
                      <span>Upload Poster</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={isUploading}
                        onChange={(e) => handleUploadMedia(e, "poster")}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setPosterPickerOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige"
                    >
                      <FolderOpen aria-hidden="true" className="h-3 w-3" />
                      <span>Pick Poster</span>
                    </button>
                    {form.thumbnail_url ? (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, thumbnail_url: "" }))
                        }
                        className="cursor-pointer text-xs text-error hover:underline"
                      >
                        Clear Poster
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-[10px] border border-dashed border-sand bg-surface-elevated/70 px-4 py-8 text-center text-xs text-muted">
                No image or video selected yet. Upload a performance image or video above to preview it here.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
            <Input
              label="Display Order"
              type="number"
              min={0}
              max={999}
              value={form.display_order}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, display_order: e.target.value }))
              }
            />

            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-deep-navy sm:mt-6">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_published: e.target.checked }))
                }
                className="h-4 w-4 accent-navy"
              />
              <span>Publish to public website immediately</span>
            </label>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending || isUploading}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isPending || isUploading}
            >
              {editing ? "Save Changes" : "Add Performance"}
            </Button>
          </div>
        </form>
      </AdminModal>

      <MediaPickerModal
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="performances"
        acceptVideo
        onSelect={({ url }) =>
          setForm((prev) => {
            const video = isVideoMediaUrl(url);
            return {
              ...prev,
              media_type: video ? "video_upload" : "image",
              media_url: url,
              thumbnail_url: video ? prev.thumbnail_url : url,
            };
          })
        }
      />

      <MediaPickerModal
        isOpen={posterPickerOpen}
        onClose={() => setPosterPickerOpen(false)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="performances"
        onSelect={({ url }) =>
          setForm((prev) => ({ ...prev, thumbnail_url: url }))
        }
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Performance"
        description={`Remove "${deleteTarget?.title ?? ""}" from Classes & Performances? Any unreferenced uploaded media file will also be removed from storage.`}
        confirmLabel="Delete Performance"
        isLoading={isPending}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             2. Events Subsection                           */
/* -------------------------------------------------------------------------- */

function EventsPanel({
  events,
  error,
  schemaMissing,
  mediaLibrary,
  unconfigured,
}: {
  events: StudioItemRow[];
  error: string | null;
  schemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
}) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudioItemRow | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [newBullet, setNewBullet] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StudioItemRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalEventVideos = events
    .filter((ev) => ev.is_active)
    .reduce(
      (sum, ev) => sum + (Array.isArray(ev.videos) ? ev.videos.length : 0),
      0,
    );

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setNewBullet("");
    setForm({
      ...EMPTY_EVENT_FORM,
      display_order: String(events.length),
    });
    setIsModalOpen(true);
  };

  const openEdit = (item: StudioItemRow) => {
    setEditing(item);
    setFormError(null);
    setNewBullet("");
    const existingImages =
      Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : item.thumbnail_url
          ? [item.thumbnail_url]
          : [];
    setForm({
      header: item.header,
      subheading: item.subheading ?? "",
      description: item.description ?? "",
      bullet_points: Array.isArray(item.bullet_points)
        ? [...item.bullet_points]
        : [],
      images: existingImages,
      videos: Array.isArray(item.videos) ? [...item.videos] : [],
      link: item.link ?? "",
      display_order: String(item.display_order),
      is_active: item.is_active,
    });
    setIsModalOpen(true);
  };

  const handleAddBullet = () => {
    const trimmed = newBullet.trim();
    if (!trimmed) return;
    if (form.bullet_points.length >= 20) {
      toast.error("Maximum of 20 bullet points per event.");
      return;
    }
    setForm((prev) => ({
      ...prev,
      bullet_points: [...prev.bullet_points, trimmed],
    }));
    setNewBullet("");
  };

  const handleUpdateBullet = (index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      bullet_points: prev.bullet_points.map((bp, i) =>
        i === index ? value : bp,
      ),
    }));
  };

  const handleMoveBullet = (index: number, direction: "up" | "down") => {
    const swapIdx = direction === "up" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= form.bullet_points.length) return;
    setForm((prev) => {
      const next = [...prev.bullet_points];
      [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
      return { ...prev, bullet_points: next };
    });
  };

  const handleRemoveBullet = (index: number) => {
    setForm((prev) => ({
      ...prev,
      bullet_points: prev.bullet_points.filter((_, i) => i !== index),
    }));
  };

  const handleUploadEventImages = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    setIsUploading(true);
    setFormError(null);
    const uploadedUrls: string[] = [];
    try {
      for (const file of files) {
        const res = await uploadCmsFileToStorage(file, "events");
        if (res.mediaType === "image") {
          uploadedUrls.push(res.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls].slice(0, 12),
        }));
        toast.success(
          `${uploadedUrls.length} event image${uploadedUrls.length > 1 ? "s" : ""} uploaded.`,
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to upload event images.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleMoveEventImage = (index: number, direction: "left" | "right") => {
    const swapIdx = direction === "left" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= form.images.length) return;
    setForm((prev) => {
      const next = [...prev.images];
      [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
      return { ...prev, images: next };
    });
  };

  const handleUploadEventVideos = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    setIsUploading(true);
    setFormError(null);
    const uploadedUrls: string[] = [];
    try {
      for (const file of files) {
        const res = await uploadCmsFileToStorage(file, "events");
        if (res.mediaType === "video") {
          uploadedUrls.push(res.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          videos: [...prev.videos, ...uploadedUrls].slice(0, 6),
        }));
        toast.success(
          `${uploadedUrls.length} event video${uploadedUrls.length > 1 ? "s" : ""} uploaded.`,
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to upload event videos.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanedBullets = form.bullet_points
      .map((bp) => bp.trim())
      .filter(Boolean);

    const parsed = classEventSchema.safeParse({
      header: form.header,
      subheading: form.subheading,
      description: form.description,
      bullet_points: cleanedBullets,
      images: form.images,
      videos: form.videos,
      thumbnail_url: form.images[0] ?? "",
      link: form.link,
      is_active: form.is_active,
      display_order: form.display_order,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please complete required event fields.",
      );
      return;
    }

    startTransition(async () => {
      const res = editing
        ? await updateStudioItemAction(editing.id, parsed.data)
        : await createStudioItemAction(parsed.data);

      if (!res.ok) {
        const msg = res.error ?? "Unable to save event.";
        setFormError(msg);
        toast.error(msg);
        return;
      }

      toast.success(res.message ?? "Event saved.");
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleToggleActive = (item: StudioItemRow) => {
    startTransition(async () => {
      const res = await toggleStudioItemActiveAction(item.id, !item.is_active);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to update visibility.");
        return;
      }
      toast.success(res.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteStudioItemAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to delete event.");
        return;
      }
      toast.success(res.message ?? "Event removed.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Events &amp; Performance Bookings
          </h2>
          <p className="text-xs text-muted">
            Manage events featured in the homepage{" "}
            <strong className="font-semibold text-deep-navy">
              Performance &amp; Event Booking
            </strong>{" "}
            section. Up to 3 events / 3 videos appear on the homepage, with{" "}
            <Link
              href={siteConfig.routes.events}
              target="_blank"
              className="font-medium text-brown underline"
            >
              /events
            </Link>{" "}
            displaying all ({totalEventVideos} published event video
            {totalEventVideos === 1 ? "" : "s"}).
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={unconfigured || schemaMissing}
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
        >
          Add Event
        </Button>
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          schemaMissing={schemaMissing}
          onRetry={() => router.refresh()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events available at the moment."
          description="Stay connected for upcoming musical experiences, or click Add Event to create a new showcase."
          action={
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={unconfigured || schemaMissing}
              onClick={openCreate}
            >
              Add First Event
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {events.map((item) => {
            const imgs =
              Array.isArray(item.images) && item.images.length > 0
                ? item.images
                : item.thumbnail_url
                  ? [item.thumbnail_url]
                  : [];
            const vids = Array.isArray(item.videos) ? item.videos : [];
            const bullets = Array.isArray(item.bullet_points)
              ? item.bullet_points
              : [];

            return (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between gap-4 p-5"
              >
                <div className="space-y-3">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[10px] border border-sand bg-beige">
                    {imgs[0] ? (
                      <Image
                        src={imgs[0]}
                        alt={item.header}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(imgs[0])}
                        sizes="(min-width: 768px) 45vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                        No event cover image
                      </div>
                    )}

                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#0C1629]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                        {imgs.length} Photo{imgs.length === 1 ? "" : "s"}
                      </span>
                      {vids.length > 0 ? (
                        <span className="rounded-full bg-brown/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                          {vids.length} Video{vids.length === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {item.subheading ? (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                          {item.subheading}
                        </p>
                      ) : null}
                      <h3 className="font-serif text-xl font-semibold text-deep-navy">
                        {item.header}
                      </h3>
                    </div>
                    <StatusBadge
                      tone={item.is_active ? "active" : "inactive"}
                    />
                  </div>

                  {item.description ? (
                    <p className="text-xs leading-relaxed text-muted line-clamp-2">
                      {item.description}
                    </p>
                  ) : null}

                  {bullets.length > 0 ? (
                    <ul className="space-y-1 border-t border-sand/60 pt-2.5 text-xs text-deep-navy">
                      {bullets.slice(0, 3).map((bp, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brown"
                          />
                          <span className="line-clamp-1">{bp}</span>
                        </li>
                      ))}
                      {bullets.length > 3 ? (
                        <li className="text-[11px] text-muted">
                          +{bullets.length - 3} more highlights
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </div>

                <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                  <span className="text-xs text-muted">
                    Order: {item.display_order}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleActive(item)}
                      aria-label={
                        item.is_active
                          ? `Hide ${item.header}`
                          : `Publish ${item.header}`
                      }
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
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
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.header}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.header}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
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

      <AdminModal
        isOpen={isModalOpen}
        onClose={() => !isPending && !isUploading && setIsModalOpen(false)}
        title={editing ? "Edit Event" : "Add Event"}
        description="Configure event headline, detailed description, bullet point highlights, and image gallery or videos."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {formError ? (
            <ErrorBanner title="Validation Error" message={formError} />
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Headline *"
              required
              value={form.header}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, header: e.target.value }))
              }
              placeholder="e.g., Live Acoustic Ensemble & Event Booking"
            />
            <Input
              label="Category / Subtitle (Optional)"
              value={form.subheading}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subheading: e.target.value }))
              }
              placeholder="e.g., Private Recitals & Corporate Evenings"
            />
          </div>

          <div>
            <label
              htmlFor="event-description"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Description *
            </label>
            <textarea
              id="event-description"
              rows={3}
              required
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Provide complete details about this event package, stage setup, instruments, and format..."
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          {/* Bullet Points Editor */}
          <div className="space-y-3 rounded-[12px] border border-sand bg-cream/60 p-4">
            <div className="flex items-center gap-2">
              <ListChecks aria-hidden="true" className="h-4 w-4 text-brown" />
              <div>
                <p className="text-sm font-medium text-deep-navy">
                  Bullet Points / Highlights
                </p>
                <p className="text-xs text-muted">
                  Add, edit, reorder, or remove key inclusions shown on the event card and modal.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newBullet}
                onChange={(e) => setNewBullet(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddBullet();
                  }
                }}
                placeholder="e.g., Custom curated 90-minute classical & contemporary setlist"
                className="flex-1 rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleAddBullet}
              >
                Add Bullet Point
              </Button>
            </div>

            {form.bullet_points.length > 0 ? (
              <ul className="space-y-2">
                {form.bullet_points.map((bp, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 rounded-[10px] border border-sand bg-surface-elevated p-2"
                  >
                    <span className="px-1.5 text-xs font-semibold text-muted">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={bp}
                      onChange={(e) => handleUpdateBullet(idx, e.target.value)}
                      aria-label={`Bullet point ${idx + 1}`}
                      className="flex-1 bg-transparent text-sm text-deep-navy focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveBullet(idx, "up")}
                      aria-label={`Move bullet point ${idx + 1} up`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-sand text-deep-navy hover:bg-beige disabled:opacity-40"
                    >
                      <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.bullet_points.length - 1}
                      onClick={() => handleMoveBullet(idx, "down")}
                      aria-label={`Move bullet point ${idx + 1} down`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-sand text-deep-navy hover:bg-beige disabled:opacity-40"
                    >
                      <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveBullet(idx)}
                      aria-label={`Remove bullet point ${idx + 1}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-sand text-error hover:bg-error/10"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs italic text-muted">
                No bullet points added yet. Add points above to highlight features.
              </p>
            )}
          </div>

          {/* Multi-Image Upload */}
          <div className="space-y-3 rounded-[12px] border border-sand bg-cream/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-deep-navy">
                  Event Images (Required: 1 or more) *
                </p>
                <p className="text-xs text-muted">
                  Upload one or multiple images (JPG/PNG/WebP/AVIF, max 5 MB each). Multiple images display as an interactive carousel.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige">
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{isUploading ? "Uploading..." : "Upload Images"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    disabled={isUploading}
                    onChange={handleUploadEventImages}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setImagePickerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige"
                >
                  <FolderOpen aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>

            {form.images.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {form.images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="overflow-hidden rounded-[10px] border border-sand bg-surface-elevated"
                  >
                    <div className="relative aspect-[4/3] w-full bg-beige">
                      <Image
                        src={url}
                        alt={`Event image ${idx + 1}`}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(url)}
                        sizes="200px"
                        className="object-cover"
                      />
                      {idx === 0 ? (
                        <span className="absolute left-2 top-2 rounded-full bg-navy/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                          Cover
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveEventImage(idx, "left")}
                          aria-label={`Move image ${idx + 1} left`}
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sand text-deep-navy hover:bg-beige disabled:opacity-40"
                        >
                          <ArrowLeft aria-hidden="true" className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.images.length - 1}
                          onClick={() => handleMoveEventImage(idx, "right")}
                          aria-label={`Move image ${idx + 1} right`}
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sand text-deep-navy hover:bg-beige disabled:opacity-40"
                        >
                          <ArrowRight aria-hidden="true" className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label={`Remove image ${idx + 1}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sand text-error hover:bg-error/10"
                      >
                        <X aria-hidden="true" className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[10px] border border-dashed border-sand bg-surface-elevated/70 px-4 py-6 text-center text-xs text-muted">
                No event images uploaded yet. Upload one or more images above.
              </div>
            )}
          </div>

          {/* Optional Event Videos */}
          <div className="space-y-3 rounded-[12px] border border-sand bg-cream/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-deep-navy">
                  Event Videos (Optional)
                </p>
                <p className="text-xs text-muted">
                  Optional performance clips (MP4/WebM/MOV, max 50 MB). Homepage renders at most 3 event videos across this section.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige">
                <Video aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{isUploading ? "Uploading..." : "Upload Video"}</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  multiple
                  disabled={isUploading}
                  onChange={handleUploadEventVideos}
                  className="sr-only"
                />
              </label>
            </div>

            {form.videos.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {form.videos.map((vidUrl, idx) => (
                  <div
                    key={`${vidUrl}-${idx}`}
                    className="overflow-hidden rounded-[10px] border border-sand bg-[#0C1629]"
                  >
                    <video
                      src={vidUrl}
                      controls
                      playsInline
                      className="aspect-video w-full"
                    />
                    <div className="flex items-center justify-between bg-surface-elevated px-3 py-1.5 text-xs">
                      <span className="text-muted">Event Clip {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            videos: prev.videos.filter((_, i) => i !== idx),
                          }))
                        }
                        className="cursor-pointer font-medium text-error hover:underline"
                      >
                        Remove Video
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-center">
            <Input
              label="Booking / Info URL (Optional)"
              value={form.link}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, link: e.target.value }))
              }
              placeholder="https://... or /#contact"
            />
            <Input
              label="Display Order"
              type="number"
              min={0}
              max={999}
              value={form.display_order}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, display_order: e.target.value }))
              }
            />
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-deep-navy sm:mt-6">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="h-4 w-4 accent-navy"
              />
              <span>Publish to website</span>
            </label>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending || isUploading}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isPending || isUploading}
            >
              {editing ? "Save Changes" : "Add Event"}
            </Button>
          </div>
        </form>
      </AdminModal>

      <MediaPickerModal
        isOpen={imagePickerOpen}
        onClose={() => setImagePickerOpen(false)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="events"
        onSelect={({ url }) =>
          setForm((prev) => ({
            ...prev,
            images: prev.images.includes(url)
              ? prev.images
              : [...prev.images, url].slice(0, 12),
          }))
        }
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Event"
        description={`Remove "${deleteTarget?.header ?? ""}" from Performance & Event Booking? Unreferenced media files will also be removed from storage.`}
        confirmLabel="Delete Event"
        isLoading={isPending}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                       Class Management Container                       */
/* -------------------------------------------------------------------------- */

const CLASS_MANAGEMENT_TABS: ReadonlyArray<{
  id: ClassManagementTabId;
  label: string;
  icon: typeof Clapperboard;
}> = [
  { id: "performance", label: "Performance", icon: Clapperboard },
  { id: "events", label: "Events", icon: CalendarDays },
];

export function ClassManagement({
  workspace,
  defaultTab = "performance",
}: ClassManagementProps) {
  const [activeTab, setActiveTab] = useState<ClassManagementTabId>(defaultTab);

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Performances & Events"
        title="Performances & Events"
        description="Manage published Performance recitals (images and videos) and Event booking showcases directly connected to your public homepage."
      />

      {workspace.unconfigured ? (
        <ErrorBanner
          title="Supabase Environment Required"
          message="Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to manage class entries."
        />
      ) : null}

      {workspace.extendedColumnsMissing ? (
        <ErrorBanner
          title="Database Migration Recommended"
          message="Run supabase/migrations/014_portfolio_performance_and_events.sql in your Supabase SQL editor to enable Performance subheadings, Event bullet points, multi-image galleries, and Event videos."
        />
      ) : null}

      {/* Strictly Two Class Management Subsections: Performance & Events */}
      <div
        role="tablist"
        aria-label="Class management subsections"
        className="flex flex-wrap gap-2 border-b border-sand pb-3"
      >
        {CLASS_MANAGEMENT_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-navy text-cream shadow-soft"
                  : "border border-sand bg-surface-elevated text-deep-navy hover:bg-beige",
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "performance" ? (
        <PerformancePanel
          performances={workspace.performances}
          error={workspace.performancesError}
          schemaMissing={workspace.performancesSchemaMissing}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
        />
      ) : (
        <EventsPanel
          events={workspace.events}
          error={workspace.eventsError}
          schemaMissing={workspace.eventsSchemaMissing}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
        />
      )}
    </div>
  );
}
