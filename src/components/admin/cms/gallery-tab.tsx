"use client";

import { useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  MonitorPlay,
  Plus,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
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
import { GalleryShowcase } from "@/components/sections/gallery-showcase";
import { Button, Input } from "@/components/ui";
import {
  createGalleryItemAction,
  deleteGalleryItemAction,
  reorderGalleryItemsAction,
  toggleGalleryItemPublishAction,
  updateGalleryItemAction,
} from "@/lib/admin/actions";
import { getYouTubeThumbnailUrl, type PublicGalleryItem } from "@/lib/cms/defaults";
import { GALLERY_MEDIA_TYPES, type GalleryMediaType } from "@/lib/schemas/admin";
import type { GalleryItemRow, MediaLibraryRow } from "@/lib/supabase/admin-queries";

export interface GalleryTabProps {
  galleryItems: GalleryItemRow[];
  galleryError: string | null;
  gallerySchemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
}

const MEDIA_TYPE_LABELS: Record<GalleryMediaType, string> = {
  image: "Photo / Image",
  video_upload: "Uploaded Video (MP4/WebM)",
  youtube: "YouTube Video URL",
  instagram_reel: "Instagram Reel URL",
};

interface GalleryFormState {
  title: string;
  description: string;
  media_type: GalleryMediaType;
  media_url: string;
  thumbnail_url: string;
  category: string;
  display_order: string;
  is_published: boolean;
}

const EMPTY_GALLERY_FORM: GalleryFormState = {
  title: "",
  description: "",
  media_type: "image",
  media_url: "",
  thumbnail_url: "",
  category: "",
  display_order: "0",
  is_published: true,
};

function toPreviewGalleryItems(rows: GalleryItemRow[]): PublicGalleryItem[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    subheading: row.subheading ?? null,
    description: row.description,
    mediaType: (row.media_type as PublicGalleryItem["mediaType"]) || "image",
    mediaUrl: row.media_url,
    thumbnailUrl: row.thumbnail_url,
    category: row.category,
  }));
}

export function GalleryTab({
  galleryItems,
  galleryError,
  gallerySchemaMissing,
  mediaLibrary,
  unconfigured,
}: GalleryTabProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItemRow | null>(null);
  const [form, setForm] = useState<GalleryFormState>(EMPTY_GALLERY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [pickerTarget, setPickerTarget] = useState<"media" | "thumbnail" | null>(
    null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [singlePreviewItem, setSinglePreviewItem] =
    useState<GalleryItemRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItemRow | null>(null);
  const [unpublishTarget, setUnpublishTarget] =
    useState<GalleryItemRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_GALLERY_FORM,
      display_order: String(galleryItems.length),
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: GalleryItemRow) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      description: item.description ?? "",
      media_type: (item.media_type as GalleryMediaType) || "image",
      media_url: item.media_url,
      thumbnail_url: item.thumbnail_url ?? "",
      category: item.category ?? "",
      display_order: String(item.display_order ?? 0),
      is_published: item.is_published,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleDirectUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    slot: "media" | "thumbnail",
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFormError(null);
    setIsUploading(true);
    try {
      const folder = slot === "media" && file.type.startsWith("video/")
        ? "videos"
        : "gallery";
      const uploaded = await uploadCmsFileToStorage(file, folder);
      if (slot === "media") {
        setForm((prev) => ({
          ...prev,
          media_type: uploaded.mediaType === "video" ? "video_upload" : "image",
          media_url: uploaded.url,
          title:
            prev.title.trim() ||
            file.name.replace(/\.[^.]+$/, "").slice(0, 100),
        }));
      } else {
        setForm((prev) => ({ ...prev, thumbnail_url: uploaded.url }));
      }
      toast.success("Uploaded to Supabase Storage.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const submitForm = (publishState: boolean) => {
    setFormError(null);
    const payload = {
      title: form.title,
      description: form.description,
      media_type: form.media_type,
      media_url: form.media_url,
      thumbnail_url: form.thumbnail_url,
      category: form.category,
      display_order: Number(form.display_order || 0),
      is_published: publishState,
    };

    startTransition(async () => {
      const result = editingItem
        ? await updateGalleryItemAction(editingItem.id, payload)
        : await createGalleryItemAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save gallery item.");
        return;
      }

      toast.success(result.message ?? "Saved.");
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= galleryItems.length) return;
    const nextOrder = [...galleryItems];
    [nextOrder[index], nextOrder[swapIndex]] = [
      nextOrder[swapIndex],
      nextOrder[index],
    ];

    startTransition(async () => {
      const res = await reorderGalleryItemsAction(nextOrder.map((item) => item.id));
      if (!res.ok) {
        toast.error(res.error ?? "Unable to reorder gallery.");
        return;
      }
      toast.success(res.message ?? "Order saved.");
      router.refresh();
    });
  };

  const handleTogglePublish = (item: GalleryItemRow, nextState: boolean) => {
    startTransition(async () => {
      const res = await toggleGalleryItemPublishAction(item.id, nextState);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to update visibility.");
        return;
      }
      toast.success(res.message ?? "Updated.");
      setUnpublishTarget(null);
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteGalleryItemAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to delete gallery item.");
        return;
      }
      toast.success(res.message ?? "Deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const previewableDraftItem: PublicGalleryItem = {
    id: editingItem?.id ?? "draft-gallery",
    title: form.title || "Gallery Item Preview",
    subheading: null,
    description: form.description || null,
    mediaType: form.media_type,
    mediaUrl: form.media_url,
    thumbnailUrl: form.thumbnail_url || null,
    category: form.category || null,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Gallery &amp; Video Management
          </h2>
          <p className="text-xs text-muted">
            Publish photos, uploaded studio videos, YouTube recitals, and Instagram Reels to the Samson homepage Gallery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {galleryItems.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<MonitorPlay className="h-4 w-4" />}
              onClick={() => {
                setSinglePreviewItem(null);
                setIsPreviewOpen(true);
              }}
            >
              Preview Gallery
            </Button>
          ) : null}

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={unconfigured || gallerySchemaMissing}
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Add Media / Video
          </Button>
        </div>
      </div>

      {galleryError ? (
        <ErrorBanner message={galleryError} schemaMissing={gallerySchemaMissing} />
      ) : null}

      {galleryItems.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No gallery media added yet"
          description="Add photos, studio videos, YouTube links, or Instagram Reels. Only published items appear on the public homepage."
          action={
            !unconfigured && !gallerySchemaMissing ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openCreateModal}
              >
                Add First Gallery Item
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {galleryItems.map((item, idx) => {
            const poster =
              item.thumbnail_url ||
              (item.media_type === "image"
                ? item.media_url
                : item.media_type === "youtube"
                  ? getYouTubeThumbnailUrl(item.media_url)
                  : null);

            return (
              <article
                key={item.id}
                className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-[8px] border border-sand bg-beige">
                    {poster ? (
                      <Image
                        src={poster}
                        alt={item.title}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(poster)}
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-brown">
                        {item.media_type === "instagram_reel" ? (
                          <Film aria-hidden="true" className="h-5 w-5" />
                        ) : item.media_type === "image" ? (
                          <ImageIcon aria-hidden="true" className="h-5 w-5" />
                        ) : (
                          <Video aria-hidden="true" className="h-5 w-5" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brown">
                        {MEDIA_TYPE_LABELS[(item.media_type as GalleryMediaType) || "image"]}
                      </span>
                      <StatusBadge
                        tone={item.is_published ? "active" : "inactive"}
                        label={item.is_published ? "Published" : "Draft"}
                      />
                      {item.category ? (
                        <span className="rounded-full border border-sand bg-beige/65 px-2 py-0.5 text-[10px] text-deep-navy">
                          {item.category}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate font-serif text-lg font-semibold text-deep-navy">
                      {item.title}
                    </p>
                    {item.description ? (
                      <p className="truncate text-xs text-muted max-w-lg">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || isPending}
                    onClick={() => handleMove(idx, -1)}
                    aria-label={`Move ${item.title} earlier`}
                    title="Move up"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === galleryItems.length - 1 || isPending}
                    onClick={() => handleMove(idx, 1)}
                    aria-label={`Move ${item.title} later`}
                    title="Move down"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSinglePreviewItem(item);
                      setIsPreviewOpen(true);
                    }}
                    aria-label={`Preview ${item.title}`}
                    title="Preview"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                  >
                    <MonitorPlay aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      item.is_published
                        ? setUnpublishTarget(item)
                        : handleTogglePublish(item, true)
                    }
                    aria-label={
                      item.is_published
                        ? `Unpublish ${item.title}`
                        : `Publish ${item.title}`
                    }
                    title={item.is_published ? "Unpublish" : "Publish"}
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
                    onClick={() => openEditModal(item)}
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
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Gallery & Video Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => !isPending && !isUploading && setIsModalOpen(false)}
        title={editingItem ? `Edit "${editingItem.title}"` : "Add Gallery Media or Video"}
        description="Support photos, studio video uploads, YouTube links, and Instagram Reels."
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitForm(true);
          }}
          className="space-y-4"
        >
          {formError ? (
            <ErrorBanner title="Validation or Upload Error" message={formError} />
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gallery-media-type"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Media Type
              </label>
              <select
                id="gallery-media-type"
                value={form.media_type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    media_type: e.target.value as GalleryMediaType,
                  }))
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              >
                {GALLERY_MEDIA_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {MEDIA_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Category Tag (Optional)"
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category: e.target.value }))
              }
              placeholder="e.g., Recitals, Piano Studio, Reels"
            />
          </div>

          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="e.g., Winter Conservatory Recital Highlight"
          />

          <div className="rounded-[12px] border border-sand bg-beige/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
                {form.media_type === "image"
                  ? "Image Source"
                  : form.media_type === "video_upload"
                    ? "Video Upload (MP4, WebM, MOV up to 50 MB)"
                    : form.media_type === "youtube"
                      ? "YouTube Video Link"
                      : "Instagram Reel Link"}
              </span>

              {form.media_type === "image" || form.media_type === "video_upload" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige">
                    <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{isUploading ? "Uploading..." : "Upload File"}</span>
                    <input
                      type="file"
                      accept={
                        form.media_type === "video_upload"
                          ? "video/mp4,video/webm,video/quicktime"
                          : "image/jpeg,image/png,image/webp,image/avif"
                      }
                      onChange={(e) => void handleDirectUpload(e, "media")}
                      className="hidden"
                    />
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPickerTarget("media")}
                  >
                    Media Library
                  </Button>
                </div>
              ) : null}
            </div>

            <Input
              required
              aria-label="Media source URL"
              value={form.media_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, media_url: e.target.value }))
              }
              placeholder={
                form.media_type === "youtube"
                  ? "https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  : form.media_type === "instagram_reel"
                    ? "https://www.instagram.com/reel/.../"
                    : "Uploaded URL or /images/..."
              }
            />
          </div>

          <div className="rounded-[12px] border border-sand bg-beige/25 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
                Custom Thumbnail Image (Optional)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-surface-elevated px-3 py-1.5 text-xs font-medium text-deep-navy hover:bg-beige">
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Upload Thumbnail</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => void handleDirectUpload(e, "thumbnail")}
                    className="hidden"
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPickerTarget("thumbnail")}
                >
                  Media Library
                </Button>
              </div>
            </div>
            <Input
              aria-label="Custom thumbnail image URL"
              value={form.thumbnail_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, thumbnail_url: e.target.value }))
              }
              placeholder="Optional poster image URL (YouTube uses video thumbnail automatically)"
            />
          </div>

          <div>
            <label
              htmlFor="gallery-description"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Description
            </label>
            <textarea
              id="gallery-description"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Short context shown on gallery cards and viewer..."
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!form.media_url.trim()}
              leftIcon={<MonitorPlay className="h-4 w-4" />}
              onClick={() => {
                setSinglePreviewItem({
                  id: previewableDraftItem.id,
                  title: previewableDraftItem.title,
                  subheading: previewableDraftItem.subheading,
                  description: previewableDraftItem.description,
                  media_type: previewableDraftItem.mediaType,
                  media_url: previewableDraftItem.mediaUrl,
                  thumbnail_url: previewableDraftItem.thumbnailUrl,
                  category: previewableDraftItem.category,
                  is_published: form.is_published,
                  display_order: Number(form.display_order || 0),
                  created_at: "",
                  updated_at: "",
                });
                setIsPreviewOpen(true);
              }}
            >
              Preview
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isPending || isUploading}
                onClick={() => submitForm(false)}
              >
                Save as Draft
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isPending || isUploading}
              >
                Publish to Gallery
              </Button>
            </div>
          </div>
        </form>
      </AdminModal>

      <MediaPickerModal
        isOpen={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="gallery"
        acceptVideo={pickerTarget === "media" && form.media_type === "video_upload"}
        onSelect={({ url }) => {
          if (pickerTarget === "media") {
            setForm((prev) => ({ ...prev, media_url: url }));
          } else {
            setForm((prev) => ({ ...prev, thumbnail_url: url }));
          }
        }}
      />

      <AdminModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Public Gallery & Video Preview"
        description="Live rendering using the Samson GalleryShowcase component."
        size="lg"
      >
        <div className="max-h-[70vh] overflow-y-auto rounded-[12px] border border-sand">
          <GalleryShowcase
            items={toPreviewGalleryItems(
              singlePreviewItem ? [singlePreviewItem] : galleryItems,
            )}
          />
        </div>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(unpublishTarget)}
        title={`Unpublish "${unpublishTarget?.title ?? ""}"?`}
        description="This hides the gallery item from the public Samson website and saves it as a draft."
        confirmLabel="Unpublish"
        tone="default"
        isLoading={isPending}
        onConfirm={() => {
          if (unpublishTarget) {
            handleTogglePublish(unpublishTarget, false);
          }
        }}
        onCancel={() => setUnpublishTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ""}"?`}
        description="This permanently removes this item from your Website Gallery."
        confirmLabel="Delete Item"
        isLoading={isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
