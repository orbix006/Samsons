"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  StatusBadge,
} from "@/components/admin";
import { CmsSectionToolbar } from "@/components/admin/cms/cms-editorial-tabs";
import {
  MediaPickerModal,
  uploadCmsFileToStorage,
} from "@/components/admin/cms/media-library-panel";
import { Button, Input } from "@/components/ui";
import {
  createStudioItemAction,
  deleteStudioItemAction,
  saveCmsSectionAction,
  setCmsSectionPublishAction,
  toggleStudioItemActiveAction,
  updateStudioItemAction,
} from "@/lib/admin/actions";
import type { CmsClassesStudioContent } from "@/lib/cms/defaults";
import type {
  AdminCmsSectionRecord,
  MediaLibraryRow,
  StudioItemRow,
} from "@/lib/supabase/admin-queries";

export interface ClassesStudioTabProps {
  record: AdminCmsSectionRecord<CmsClassesStudioContent>;
  studioItems: StudioItemRow[];
  studioError: string | null;
  studioSchemaMissing: boolean;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
  siteContentSchemaMissing: boolean;
}

interface StudioFormState {
  header: string;
  subheading: string;
  description: string;
  link: string;
  thumbnail_url: string;
  display_order: string;
  is_active: boolean;
}

const EMPTY_STUDIO_FORM: StudioFormState = {
  header: "",
  subheading: "",
  description: "",
  link: "",
  thumbnail_url: "",
  display_order: "0",
  is_active: true,
};

export function ClassesStudioTab({
  record,
  studioItems,
  studioError,
  studioSchemaMissing,
  mediaLibrary,
  unconfigured,
  siteContentSchemaMissing,
}: ClassesStudioTabProps) {
  const router = useRouter();
  const [form, setForm] = useState<CmsClassesStudioContent>(record.content);
  const [editorialError, setEditorialError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [editingStudio, setEditingStudio] = useState<StudioItemRow | null>(null);
  const [isStudioModalOpen, setIsStudioModalOpen] = useState(false);
  const [studioForm, setStudioForm] =
    useState<StudioFormState>(EMPTY_STUDIO_FORM);
  const [studioFormError, setStudioFormError] = useState<string | null>(null);
  const [deleteStudioTarget, setDeleteStudioTarget] =
    useState<StudioItemRow | null>(null);

  const [supportingPickerIdx, setSupportingPickerIdx] = useState<number | null>(
    null,
  );
  const [studioThumbPickerOpen, setStudioThumbPickerOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSaveEditorial = (publish: boolean) => {
    setEditorialError(null);
    startTransition(async () => {
      const res = await saveCmsSectionAction("classes_studio", form, publish);
      if (!res.ok) {
        setEditorialError(
          res.error ?? "Unable to save Classes & Studio headings.",
        );
        return;
      }
      toast.success(res.message ?? "Saved.");
      router.refresh();
    });
  };

  const handleUnpublishEditorial = () => {
    startTransition(async () => {
      const res = await setCmsSectionPublishAction("classes_studio", false);
      if (!res.ok) {
        setEditorialError(res.error ?? "Unable to unpublish.");
        return;
      }
      toast.success(res.message ?? "Unpublished.");
      router.refresh();
    });
  };

  const openCreateStudio = () => {
    setEditingStudio(null);
    setStudioForm({
      ...EMPTY_STUDIO_FORM,
      display_order: String(studioItems.length),
    });
    setStudioFormError(null);
    setIsStudioModalOpen(true);
  };

  const openEditStudio = (item: StudioItemRow) => {
    setEditingStudio(item);
    setStudioForm({
      header: item.header,
      subheading: item.subheading ?? "",
      description: item.description ?? "",
      link: item.link ?? "",
      thumbnail_url: item.thumbnail_url ?? "",
      display_order: String(item.display_order ?? 0),
      is_active: item.is_active,
    });
    setStudioFormError(null);
    setIsStudioModalOpen(true);
  };

  const handleSaveStudio = (event: React.FormEvent) => {
    event.preventDefault();
    setStudioFormError(null);

    const payload = {
      header: studioForm.header,
      subheading: studioForm.subheading,
      description: studioForm.description,
      link: studioForm.link,
      thumbnail_url: studioForm.thumbnail_url,
      display_order: Number(studioForm.display_order || 0),
      is_active: studioForm.is_active,
    };

    startTransition(async () => {
      const res = editingStudio
        ? await updateStudioItemAction(editingStudio.id, payload)
        : await createStudioItemAction(payload);

      if (!res.ok) {
        setStudioFormError(res.error ?? "Unable to save studio item.");
        return;
      }

      toast.success(res.message ?? "Saved.");
      setIsStudioModalOpen(false);
      router.refresh();
    });
  };

  const handleToggleStudio = (item: StudioItemRow) => {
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

  const handleDeleteStudio = () => {
    if (!deleteStudioTarget) return;
    startTransition(async () => {
      const res = await deleteStudioItemAction(deleteStudioTarget.id);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to delete studio space.");
        return;
      }
      toast.success(res.message ?? "Studio space deleted.");
      setDeleteStudioTarget(null);
      router.refresh();
    });
  };

  const handleStudioThumbUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setIsUploading(true);
    try {
      const uploaded = await uploadCmsFileToStorage(file, "studio");
      setStudioForm((prev) => ({ ...prev, thumbnail_url: uploaded.url }));
      toast.success("Thumbnail uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <CmsSectionToolbar
          sectionKey="classes_studio"
          hasDbRow={record.hasDbRow}
          isPublished={record.isPublished}
          updatedAt={record.updatedAt}
          unconfigured={unconfigured}
          schemaMissing={siteContentSchemaMissing}
          isPending={isPending}
          onPreview={() => setPreviewOpen(true)}
          onSaveDraft={() => handleSaveEditorial(false)}
          onPublish={() => handleSaveEditorial(true)}
          onUnpublishConfirmed={handleUnpublishEditorial}
        />

        {editorialError ? (
          <ErrorBanner title="Validation Error" message={editorialError} />
        ) : null}

        <section className="surface-card p-6 space-y-5">
          <h3 className="font-serif text-xl font-semibold text-deep-navy">
            Classes &amp; Studio Section Headings
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Classes Eyebrow"
              value={form.classesEyebrow}
              onChange={(e) =>
                setForm({ ...form, classesEyebrow: e.target.value })
              }
            />
            <Input
              label="Classes Heading Lead"
              value={form.classesHeading}
              onChange={(e) =>
                setForm({ ...form, classesHeading: e.target.value })
              }
            />
            <Input
              label="Classes Accent Word"
              value={form.classesHeadingAccent}
              onChange={(e) =>
                setForm({ ...form, classesHeadingAccent: e.target.value })
              }
            />
          </div>

          <Input
            label="Classes Section Description"
            value={form.classesDescription}
            onChange={(e) =>
              setForm({ ...form, classesDescription: e.target.value })
            }
          />

          <div className="border-t border-sand/70 pt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Studio Eyebrow"
              value={form.studioEyebrow}
              onChange={(e) =>
                setForm({ ...form, studioEyebrow: e.target.value })
              }
            />
            <Input
              label="Studio Heading Lead"
              value={form.studioHeading}
              onChange={(e) =>
                setForm({ ...form, studioHeading: e.target.value })
              }
            />
            <Input
              label="Studio Accent Phrase"
              value={form.studioHeadingAccent}
              onChange={(e) =>
                setForm({ ...form, studioHeadingAccent: e.target.value })
              }
            />
          </div>

          <Input
            label="Studio Section Description"
            value={form.studioDescription}
            onChange={(e) =>
              setForm({ ...form, studioDescription: e.target.value })
            }
          />

          <div>
            <label
              htmlFor="cms-studio-note"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Additional Studio Overview Content (Optional)
            </label>
            <textarea
              id="cms-studio-note"
              rows={2}
              value={form.studioSupportingNote}
              onChange={(e) =>
                setForm({ ...form, studioSupportingNote: e.target.value })
              }
              placeholder="Optional announcement, acoustic specification, or visiting note rendered above studio rows..."
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <div className="space-y-3 border-t border-sand/70 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-deep-navy">
                Supporting Studio Images ({form.studioSupportingImages.length}/6)
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={form.studioSupportingImages.length >= 6}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  setForm({
                    ...form,
                    studioSupportingImages: [
                      ...form.studioSupportingImages,
                      { src: "", alt: "" },
                    ],
                  })
                }
              >
                Add Supporting Image
              </Button>
            </div>

            {form.studioSupportingImages.map((img, idx) => (
              <div
                key={`studio-sup-${idx}`}
                className="grid grid-cols-1 gap-3 rounded-[10px] border border-sand bg-beige/25 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-5">
                  <Input
                    label="Image URL"
                    value={img.src}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        studioSupportingImages: form.studioSupportingImages.map(
                          (item, i) =>
                            i === idx ? { ...item, src: e.target.value } : item,
                        ),
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    label="Caption / Alt"
                    value={img.alt}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        studioSupportingImages: form.studioSupportingImages.map(
                          (item, i) =>
                            i === idx ? { ...item, alt: e.target.value } : item,
                        ),
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<FolderOpen className="h-3.5 w-3.5" />}
                    onClick={() => setSupportingPickerIdx(idx)}
                  >
                    Library
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        studioSupportingImages: form.studioSupportingImages.filter(
                          (_, i) => i !== idx,
                        ),
                      })
                    }
                    aria-label={`Remove supporting image ${idx + 1}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                  >
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Studio Spaces List (`studio_items`) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-deep-navy">
              Studio Spaces &amp; Rooms (`studio_items`)
            </h3>
            <p className="text-xs text-muted">
              Individual practice suites, recital halls, and studio spaces rendered in the alternating rows on the homepage.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={unconfigured || studioSchemaMissing}
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateStudio}
          >
            Add Studio Space
          </Button>
        </div>

        {studioError ? (
          <ErrorBanner message={studioError} schemaMissing={studioSchemaMissing} />
        ) : null}

        {studioItems.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No studio spaces recorded yet"
            description="Add recital rooms, practice studios, and recording spaces."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {studioItems.map((item) => (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between gap-4 p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {item.subheading ? (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                          {item.subheading}
                        </p>
                      ) : null}
                      <h4 className="font-serif text-xl font-semibold text-deep-navy">
                        {item.header}
                      </h4>
                    </div>
                    <StatusBadge
                      tone={item.is_active ? "active" : "inactive"}
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {item.description || "No description provided."}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                  <span className="text-xs text-muted">
                    Order: {item.display_order}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleStudio(item)}
                      aria-label={item.is_active ? "Hide" : "Publish"}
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
                      onClick={() => openEditStudio(item)}
                      aria-label={`Edit ${item.header}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                    >
                      <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteStudioTarget(item)}
                      aria-label={`Delete ${item.header}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AdminModal
        isOpen={isStudioModalOpen}
        onClose={() => !isPending && !isUploading && setIsStudioModalOpen(false)}
        title={editingStudio ? "Edit Studio Space" : "Add Studio Space"}
      >
        <form onSubmit={handleSaveStudio} className="space-y-4">
          {studioFormError ? (
            <ErrorBanner title="Validation Error" message={studioFormError} />
          ) : null}

          <Input
            label="Space Title"
            required
            value={studioForm.header}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, header: e.target.value }))
            }
          />
          <Input
            label="Subheading"
            value={studioForm.subheading}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, subheading: e.target.value }))
            }
          />
          <textarea
            rows={3}
            value={studioForm.description}
            onChange={(e) =>
              setStudioForm((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            placeholder="Describe this space..."
            className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
          />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-deep-navy">
                Space Thumbnail
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige">
                  <Upload aria-hidden="true" className="h-3 w-3" />
                  <span>{isUploading ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => void handleStudioThumbUpload(e)}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setStudioThumbPickerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige"
                >
                  <FolderOpen aria-hidden="true" className="h-3 w-3" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>
            <Input
              value={studioForm.thumbnail_url}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  thumbnail_url: e.target.value,
                }))
              }
              placeholder="/images/studio/studio-recital-hall.webp"
            />
          </div>

          <Input
            label="Optional Link"
            value={studioForm.link}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, link: e.target.value }))
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Display Order"
              type="number"
              min={0}
              max={999}
              value={studioForm.display_order}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  display_order: e.target.value,
                }))
              }
            />
            <label className="flex items-end pb-2 gap-2 text-sm font-medium text-deep-navy">
              <input
                type="checkbox"
                checked={studioForm.is_active}
                onChange={(e) =>
                  setStudioForm((prev) => ({
                    ...prev,
                    is_active: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-navy"
              />
              <span>Publish</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsStudioModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isPending}>
              {editingStudio ? "Save Changes" : "Add Space"}
            </Button>
          </div>
        </form>
      </AdminModal>

      <MediaPickerModal
        isOpen={supportingPickerIdx !== null}
        onClose={() => setSupportingPickerIdx(null)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="studio"
        onSelect={({ url, alt }) => {
          if (supportingPickerIdx === null) return;
          setForm({
            ...form,
            studioSupportingImages: form.studioSupportingImages.map((item, i) =>
              i === supportingPickerIdx
                ? { src: url, alt: item.alt || alt }
                : item,
            ),
          });
        }}
      />

      <MediaPickerModal
        isOpen={studioThumbPickerOpen}
        onClose={() => setStudioThumbPickerOpen(false)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag="studio"
        onSelect={({ url }) =>
          setStudioForm((prev) => ({ ...prev, thumbnail_url: url }))
        }
      />

      <AdminModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Classes & Studio Section Header Preview"
        size="lg"
      >
        <div className="space-y-6">
          <div className="rounded-[12px] border border-sand academy-surface-beige p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
              {form.classesEyebrow}
            </p>
            <h3 className="mt-1 font-serif text-3xl font-semibold text-deep-navy">
              {form.classesHeading}{" "}
              <span className="italic font-medium text-brown">
                {form.classesHeadingAccent}
              </span>
            </h3>
            <p className="mt-2 text-sm text-muted">{form.classesDescription}</p>
          </div>

          <div className="rounded-[12px] border border-sand academy-surface-cream p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
              {form.studioEyebrow}
            </p>
            <h3 className="mt-1 font-serif text-3xl font-semibold text-deep-navy">
              {form.studioHeading}{" "}
              <span className="italic font-medium text-brown">
                {form.studioHeadingAccent}
              </span>
            </h3>
            <p className="mt-2 text-sm text-muted">{form.studioDescription}</p>
            {form.studioSupportingNote ? (
              <p className="mt-4 rounded-[10px] border border-sand bg-beige/45 px-4 py-3 text-xs text-deep-navy">
                {form.studioSupportingNote}
              </p>
            ) : null}
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteStudioTarget)}
        title={`Delete "${deleteStudioTarget?.header ?? ""}"?`}
        description="This permanently removes the studio space from Supabase."
        confirmLabel="Delete Space"
        isLoading={isPending}
        onConfirm={handleDeleteStudio}
        onCancel={() => setDeleteStudioTarget(null)}
      />
    </div>
  );
}
