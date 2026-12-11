"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  Check,
  Edit3,
  Film,
  FolderOpen,
  Image as ImageIcon,
  MonitorPlay,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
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
import { Button, Input } from "@/components/ui";
import {
  createMediaAssetAction,
  deleteMediaAssetAction,
  updateMediaAssetAction,
} from "@/lib/admin/actions";
import {
  MEDIA_SECTION_TAGS,
  type MediaSectionTag,
} from "@/lib/schemas/admin";
import type { MediaLibraryRow } from "@/lib/supabase/admin-queries";
import { formatDate } from "@/lib/utils/format";

export function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

export const SECTION_TAG_LABELS: Record<MediaSectionTag, string> = {
  general: "General / Reusable",
  homepage: "Homepage",
  about: "About Us",
  story: "Our Story",
  studio: "Classes & Studio",
  gallery: "Gallery",
  performances: "Performances",
  events: "Events",
};

export async function uploadCmsFileToStorage(
  file: File,
  folder:
    | "homepage"
    | "about"
    | "story"
    | "studio"
    | "gallery"
    | "performances"
    | "events"
    | "videos"
    | "media",
): Promise<{
  url: string;
  path: string;
  bucket: "class-media" | "cms-media";
  mediaType: "image" | "video";
}> {
  const isVideo = file.type.startsWith("video/");
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  if (isVideo) {
    body.append("bucket", "cms-media");
  }

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body,
  });

  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean;
    url?: string;
    path?: string;
    bucket?: "class-media" | "cms-media";
    mediaType?: "image" | "video";
    error?: string;
  } | null;

  if (response.status === 401) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (!response.ok || !payload?.url) {
    throw new Error(
      payload?.error ??
        "Unable to upload this file. Please check the file and try again.",
    );
  }

  return {
    url: payload.url,
    path: payload.path ?? "",
    bucket: payload.bucket ?? "class-media",
    mediaType: payload.mediaType ?? (isVideo ? "video" : "image"),
  };
}

export interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaLibrary: MediaLibraryRow[];
  defaultSectionTag?: MediaSectionTag;
  acceptVideo?: boolean;
  onSelect: (asset: { url: string; alt: string }) => void;
}

export function MediaPickerModal({
  isOpen,
  onClose,
  mediaLibrary,
  defaultSectionTag = "general",
  acceptVideo = false,
  onSelect,
}: MediaPickerModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState<"all" | MediaSectionTag>("all");
  const [isUploading, setIsUploading] = useState(false);

  const selectableItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaLibrary.filter((item) => {
      if (!acceptVideo && item.media_type !== "image") return false;
      if (sectionFilter !== "all" && item.section_tag !== sectionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        (item.alt_text ?? "").toLowerCase().includes(q)
      );
    });
  }, [mediaLibrary, acceptVideo, sectionFilter, search]);

  const handleQuickUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsUploading(true);
    try {
      const folder =
        defaultSectionTag === "about" ||
        defaultSectionTag === "story" ||
        defaultSectionTag === "studio" ||
        defaultSectionTag === "gallery" ||
        defaultSectionTag === "homepage"
          ? defaultSectionTag
          : "media";
      const uploaded = await uploadCmsFileToStorage(file, folder);
      const cleanTitle = file.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Uploaded Media";

      await createMediaAssetAction({
        title: cleanTitle,
        description: "",
        alt_text: cleanTitle,
        file_url: uploaded.url,
        storage_bucket: uploaded.bucket,
        storage_path: uploaded.path,
        media_type: uploaded.mediaType,
        section_tag: defaultSectionTag,
      });

      toast.success(`Uploaded "${cleanTitle}" to Media Library.`);
      onSelect({ url: uploaded.url, alt: cleanTitle });
      router.refresh();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to upload file.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title="Select from Media Library"
      description="Reuse previously uploaded Supabase Storage assets or upload a new file directly."
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="min-w-[200px] flex-1">
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search media by title..."
                aria-label="Search media library"
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <select
              aria-label="Filter media by website section"
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(e.target.value as "all" | MediaSectionTag)
              }
              className="rounded-[10px] border border-sand bg-surface-elevated px-3 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            >
              <option value="all">All Sections</option>
              {MEDIA_SECTION_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {SECTION_TAG_LABELS[tag]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={
                acceptVideo
                  ? "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                  : "image/jpeg,image/png,image/webp,image/avif"
              }
              onChange={(e) => void handleQuickUpload(e)}
              className="hidden"
            />
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isUploading}
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Upload New
            </Button>
          </div>
        </div>

        {selectableItems.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No matching assets in Media Library"
            description="Click Upload New to upload an image to Supabase Storage and reuse it across any section."
          />
        ) : (
          <div className="grid max-h-[380px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
            {selectableItems.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => {
                  onSelect({
                    url: asset.file_url,
                    alt: asset.alt_text?.trim() || asset.title,
                  });
                  onClose();
                }}
                className="group cursor-pointer overflow-hidden rounded-[12px] border border-sand bg-beige/40 text-left transition-all hover:border-tan hover:shadow-soft focus-visible:outline-2 focus-visible:outline-navy"
              >
                <div className="relative aspect-[4/3] bg-cream">
                  {asset.media_type === "image" ? (
                    <Image
                      src={asset.file_url}
                      alt={asset.alt_text || asset.title}
                      fill
                      unoptimized={!isNextImageConfiguredSrc(asset.file_url)}
                      sizes="220px"
                      className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-navy text-tan">
                      <Film aria-hidden="true" className="h-7 w-7" />
                    </div>
                  )}
                  <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-navy/80 text-cream opacity-0 transition-opacity group-hover:opacity-100">
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="truncate text-xs font-semibold text-deep-navy">
                    {asset.title}
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    {SECTION_TAG_LABELS[(asset.section_tag as MediaSectionTag) || "general"]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </AdminModal>
  );
}

export interface MediaLibraryPanelProps {
  mediaLibrary: MediaLibraryRow[];
  mediaError: string | null;
  mediaSchemaMissing: boolean;
  unconfigured: boolean;
}

export function MediaLibraryPanel({
  mediaLibrary,
  mediaError,
  mediaSchemaMissing,
  unconfigured,
}: MediaLibraryPanelProps) {
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState<"all" | MediaSectionTag>("all");

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<MediaLibraryRow | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAlt, setFormAlt] = useState("");
  const [formSection, setFormSection] = useState<MediaSectionTag>("general");
  const [formFileUrl, setFormFileUrl] = useState("");
  const [formBucket, setFormBucket] = useState<"class-media" | "cms-media">("class-media");
  const [formPath, setFormPath] = useState("");
  const [formMediaType, setFormMediaType] = useState<"image" | "video">("image");
  const [formError, setFormError] = useState<string | null>(null);

  const [previewAsset, setPreviewAsset] = useState<MediaLibraryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaLibraryRow | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaLibrary.filter((item) => {
      if (sectionFilter !== "all" && item.section_tag !== sectionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        (item.alt_text ?? "").toLowerCase().includes(q)
      );
    });
  }, [mediaLibrary, sectionFilter, search]);

  const handleOpenUploadModal = () => {
    setEditingAsset(null);
    setFormTitle("");
    setFormDesc("");
    setFormAlt("");
    setFormSection("general");
    setFormFileUrl("");
    setFormBucket("class-media");
    setFormPath("");
    setFormMediaType("image");
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleOpenEditModal = (asset: MediaLibraryRow) => {
    setEditingAsset(asset);
    setFormTitle(asset.title);
    setFormDesc(asset.description ?? "");
    setFormAlt(asset.alt_text ?? "");
    setFormSection((asset.section_tag as MediaSectionTag) || "general");
    setFormFileUrl(asset.file_url);
    setFormBucket(asset.storage_bucket === "cms-media" ? "cms-media" : "class-media");
    setFormPath(asset.storage_path ?? "");
    setFormMediaType(asset.media_type === "video" ? "video" : "image");
    setFormError(null);
    setIsEditOpen(true);
  };

  const handleUploadFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
    targetIsReplace: boolean,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFormError(null);
    setIsUploading(true);
    try {
      const folder =
        formSection === "general" ? "media" : formSection;
      const uploaded = await uploadCmsFileToStorage(file, folder);
      setFormFileUrl(uploaded.url);
      setFormBucket(uploaded.bucket);
      setFormPath(uploaded.path);
      setFormMediaType(uploaded.mediaType);
      if (!formTitle.trim()) {
        setFormTitle(file.name.replace(/\.[^.]+$/, "").slice(0, 100));
      }
      if (!formAlt.trim()) {
        setFormAlt(file.name.replace(/\.[^.]+$/, "").slice(0, 120));
      }
      toast.success(
        targetIsReplace
          ? "Replacement uploaded. Save Asset to apply."
          : "File uploaded. Complete title & Save Asset.",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveAsset = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const payload = {
      title: formTitle,
      description: formDesc,
      alt_text: formAlt,
      file_url: formFileUrl,
      storage_bucket: formBucket,
      storage_path: formPath,
      media_type: formMediaType,
      section_tag: formSection,
    };

    startTransition(async () => {
      const result = editingAsset
        ? await updateMediaAssetAction(editingAsset.id, payload)
        : await createMediaAssetAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save media asset.");
        return;
      }
      toast.success(result.message ?? "Saved.");
      setIsEditOpen(false);
      router.refresh();
    });
  };

  const handleDeleteAsset = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteMediaAssetAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to delete media asset.");
        return;
      }
      toast.success(result.message ?? "Deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Centralized Media Library
          </h2>
          <p className="text-xs text-muted">
            Upload, preview, replace, describe, assign sections, and reuse images &amp; videos across your website via Supabase Storage.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={unconfigured || mediaSchemaMissing}
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenUploadModal}
        >
          Upload Media Asset
        </Button>
      </div>

      {mediaError ? (
        <ErrorBanner message={mediaError} schemaMissing={mediaSchemaMissing} />
      ) : null}

      <div className="surface-card flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded media by title or description..."
            aria-label="Search media assets"
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <select
          aria-label="Filter media library by section"
          value={sectionFilter}
          onChange={(e) =>
            setSectionFilter(e.target.value as "all" | MediaSectionTag)
          }
          className="rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
        >
          <option value="all">All Sections ({mediaLibrary.length})</option>
          {MEDIA_SECTION_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {SECTION_TAG_LABELS[tag]}
            </option>
          ))}
        </select>
      </div>

      {filteredAssets.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={
            mediaLibrary.length === 0
              ? "No media has been uploaded yet."
              : "No results found."
          }
          description={
            mediaLibrary.length === 0
              ? "Upload images or videos once and reuse them across Homepage, About Us, Our Story, Classes, and Events."
              : "Try adjusting your search or filters."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map((asset) => (
            <article
              key={asset.id}
              className="surface-card flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/10] bg-beige">
                {asset.media_type === "image" ? (
                  <Image
                    src={asset.file_url}
                    alt={asset.alt_text || asset.title}
                    fill
                    unoptimized={!isNextImageConfiguredSrc(asset.file_url)}
                    sizes="(min-width: 1024px) 30vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <video
                    src={asset.file_url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute left-3 top-3">
                  <StatusBadge
                    tone="active"
                    label={
                      SECTION_TAG_LABELS[
                        (asset.section_tag as MediaSectionTag) || "general"
                      ]
                    }
                  />
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div>
                  <h3 className="truncate font-serif text-lg font-semibold text-deep-navy">
                    {asset.title}
                  </h3>
                  {asset.description ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted line-clamp-2">
                      {asset.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                  <span className="text-[11px] text-muted">
                    {formatDate(asset.updated_at || asset.created_at)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      aria-label={`Preview ${asset.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      <MonitorPlay aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(asset)}
                      aria-label={`Edit or replace ${asset.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      aria-label={`Delete ${asset.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Upload / Edit / Replace Modal */}
      <AdminModal
        isOpen={isEditOpen}
        onClose={() => !isPending && !isUploading && setIsEditOpen(false)}
        title={editingAsset ? `Edit Media — ${editingAsset.title}` : "Upload Media Asset"}
        description="Images are stored in Supabase Storage and can be assigned and reused across website sections."
        size="lg"
      >
        <form onSubmit={handleSaveAsset} className="space-y-4">
          {formError ? (
            <ErrorBanner title="Upload or Validation Error" message={formError} />
          ) : null}

          <div className="rounded-[12px] border border-sand bg-beige/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                Media File (Image or Video)
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => void handleUploadFile(e, false)}
                  className="hidden"
                />
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => void handleUploadFile(e, true)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  isLoading={isUploading}
                  leftIcon={
                    formFileUrl ? (
                      <RefreshCw className="h-3.5 w-3.5" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )
                  }
                  onClick={() =>
                    (formFileUrl
                      ? replaceInputRef.current
                      : uploadInputRef.current
                    )?.click()
                  }
                >
                  {formFileUrl ? "Replace File" : "Choose File"}
                </Button>
              </div>
            </div>

            {formFileUrl ? (
              <div className="relative aspect-[16/9] max-h-56 w-full overflow-hidden rounded-[10px] border border-sand bg-cream">
                {formMediaType === "video" ? (
                  <video
                    src={formFileUrl}
                    controls
                    playsInline
                    className="h-full w-full bg-black object-contain"
                  />
                ) : (
                  <Image
                    src={formFileUrl}
                    alt={formAlt || formTitle || "Preview"}
                    fill
                    unoptimized={!isNextImageConfiguredSrc(formFileUrl)}
                    sizes="520px"
                    className="object-contain"
                  />
                )}
              </div>
            ) : null}

            <Input
              label="Direct File URL / Path"
              required
              value={formFileUrl}
              onChange={(e) => setFormFileUrl(e.target.value)}
              placeholder="Upload a file above or enter a /images/... or https://... URL"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Media Title"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Recital Hall Grand Piano"
            />

            <div>
              <label
                htmlFor="media-section-tag"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Assign to Website Section
              </label>
              <select
                id="media-section-tag"
                value={formSection}
                onChange={(e) =>
                  setFormSection(e.target.value as MediaSectionTag)
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              >
                {MEDIA_SECTION_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {SECTION_TAG_LABELS[tag]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Alt Text (Accessibility Description)"
            value={formAlt}
            onChange={(e) => setFormAlt(e.target.value)}
            placeholder="Describe what appears in the image for screen readers"
          />

          <div>
            <label
              htmlFor="media-description"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Description / Notes
            </label>
            <textarea
              id="media-description"
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Optional caption or editorial context..."
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending || isUploading}
              onClick={() => setIsEditOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isPending || isUploading}
            >
              {editingAsset ? "Save Changes" : "Save to Media Library"}
            </Button>
          </div>
        </form>
      </AdminModal>

      {/* Enlarged Preview Modal */}
      <AdminModal
        isOpen={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.title ?? "Media Preview"}
        description={previewAsset?.description ?? undefined}
        size="lg"
      >
        {previewAsset ? (
          <div className="space-y-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-sand bg-[#0C1629]">
              {previewAsset.media_type === "video" ? (
                <video
                  src={previewAsset.file_url}
                  controls
                  playsInline
                  className="h-full w-full"
                />
              ) : (
                <Image
                  src={previewAsset.file_url}
                  alt={previewAsset.alt_text || previewAsset.title}
                  fill
                  unoptimized={!isNextImageConfiguredSrc(previewAsset.file_url)}
                  sizes="720px"
                  className="object-contain"
                />
              )}
            </div>
            <p className="truncate text-xs text-muted">{previewAsset.file_url}</p>
          </div>
        ) : null}
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ""}"?`}
        description="This deletes the asset record and removes the uploaded file from Supabase Storage."
        confirmLabel="Delete Permanently"
        isLoading={isPending}
        onConfirm={handleDeleteAsset}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
