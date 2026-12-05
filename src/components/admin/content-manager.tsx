"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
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
import { Button, Input } from "@/components/ui";
import {
  createStudioItemAction,
  deleteStudioItemAction,
  saveEditorialContentAction,
  toggleStudioItemActiveAction,
  updateStudioItemAction,
} from "@/lib/admin/actions";
import type {
  EditorialContentPayload,
  StudioItemRow,
} from "@/lib/supabase/admin-queries";

export interface ContentManagerProps {
  initialStudioItems: StudioItemRow[];
  studioError: string | null;
  studioSchemaMissing: boolean;
  initialEditorial: EditorialContentPayload;
  hasDbEditorial: boolean;
  editorialError: string | null;
  editorialSchemaMissing: boolean;
  unconfigured: boolean;
  defaultTab?: "studio" | "editorial";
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

export function ContentManager({
  initialStudioItems,
  studioError,
  studioSchemaMissing,
  initialEditorial,
  hasDbEditorial,
  editorialError,
  editorialSchemaMissing,
  unconfigured,
  defaultTab = "studio",
}: ContentManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"studio" | "editorial">(defaultTab);

  // Studio items state
  const [editingStudio, setEditingStudio] = useState<StudioItemRow | null>(null);
  const [isStudioModalOpen, setIsStudioModalOpen] = useState(false);
  const [studioForm, setStudioForm] =
    useState<StudioFormState>(EMPTY_STUDIO_FORM);
  const [studioFormError, setStudioFormError] = useState<string | null>(null);
  const [deleteStudioTarget, setDeleteStudioTarget] =
    useState<StudioItemRow | null>(null);

  // Editorial & story timeline state
  const [editorial, setEditorial] =
    useState<EditorialContentPayload>(initialEditorial);
  const [deleteMilestoneIndex, setDeleteMilestoneIndex] = useState<number | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const openCreateStudio = () => {
    setEditingStudio(null);
    setStudioForm({
      ...EMPTY_STUDIO_FORM,
      display_order: String(initialStudioItems.length),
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
      toast.success(res.message ?? "Removed.");
      setDeleteStudioTarget(null);
      router.refresh();
    });
  };

  const handleAddMilestone = () => {
    const nextNumber = editorial.milestones.length + 1;
    setEditorial((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: `milestone-${Date.now()}`,
          year: "Year",
          phase: `Chapter ${String(nextNumber).padStart(2, "0")}`,
          title: "New Academy Milestone",
          description: "Describe what shaped the conservatory during this phase.",
        },
      ],
    }));
  };

  const handleConfirmRemoveMilestone = () => {
    if (deleteMilestoneIndex === null) return;
    setEditorial((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, idx) => idx !== deleteMilestoneIndex),
    }));
    setDeleteMilestoneIndex(null);
  };

  const handleSaveEditorial = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const res = await saveEditorialContentAction(editorial);
      if (!res.ok) {
        toast.error(res.error ?? "Unable to save editorial content.");
        return;
      }
      toast.success(res.message ?? "Content saved.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="CMS · studio_items & site_content"
        title="Website Content"
        description="Manage studio showcase spaces, homepage editorial copy, and chronological Our Story milestones."
        actions={
          activeTab === "studio" ? (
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
          ) : null
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-sand pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("studio")}
          className={
            activeTab === "studio"
              ? "inline-flex cursor-pointer items-center gap-2 rounded-full bg-navy px-4 py-2 text-xs font-medium text-cream shadow-soft"
              : "inline-flex cursor-pointer items-center gap-2 rounded-full border border-sand bg-surface-elevated px-4 py-2 text-xs font-medium text-deep-navy hover:bg-beige"
          }
        >
          <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Studio Spaces ({initialStudioItems.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("editorial")}
          className={
            activeTab === "editorial"
              ? "inline-flex cursor-pointer items-center gap-2 rounded-full bg-navy px-4 py-2 text-xs font-medium text-cream shadow-soft"
              : "inline-flex cursor-pointer items-center gap-2 rounded-full border border-sand bg-surface-elevated px-4 py-2 text-xs font-medium text-deep-navy hover:bg-beige"
          }
        >
          <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Story Timeline &amp; Copy</span>
        </button>
      </div>

      {activeTab === "studio" ? (
        <div className="space-y-5">
          {studioError ? (
            <ErrorBanner
              message={studioError}
              schemaMissing={studioSchemaMissing}
            />
          ) : null}

          {initialStudioItems.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No studio spaces saved in Supabase"
              description="Create records in `studio_items` to showcase your real rehearsal rooms, acoustic halls, and recording suites."
              action={
                !unconfigured && !studioSchemaMissing ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={openCreateStudio}
                  >
                    Add Studio Space
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {initialStudioItems.map((item) => (
                <article
                  key={item.id}
                  className="surface-card flex flex-col justify-between gap-4 p-6"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brown">
                        Order #{item.display_order}
                      </span>
                      <StatusBadge
                        tone={item.is_active ? "active" : "inactive"}
                      />
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-deep-navy">
                      {item.header}
                    </h3>
                    {item.subheading ? (
                      <p className="text-xs font-medium text-brown">
                        {item.subheading}
                      </p>
                    ) : null}
                    <p className="text-sm leading-relaxed text-muted">
                      {item.description || "No description set."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-sand/80 pt-3">
                    <span className="truncate text-xs text-muted max-w-[200px]">
                      {item.thumbnail_url || "No thumbnail image"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleStudio(item)}
                        aria-label={
                          item.is_active ? "Hide studio space" : "Publish studio space"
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
      ) : (
        <form onSubmit={handleSaveEditorial} className="space-y-7">
          {editorialError ? (
            <ErrorBanner
              message={editorialError}
              schemaMissing={editorialSchemaMissing}
            />
          ) : null}

          <div className="flex items-center justify-between rounded-[12px] border border-sand bg-beige/45 px-4 py-3 text-xs">
            <span className="text-muted">
              Content source:{" "}
              <strong className="text-deep-navy">
                {hasDbEditorial
                  ? "Supabase site_content (editorial_home)"
                  : "Initial site defaults (save to persist in Supabase)"}
              </strong>
            </span>
            <StatusBadge
              tone={hasDbEditorial ? "active" : "inactive"}
              label={hasDbEditorial ? "Synced" : "Not Yet Saved"}
            />
          </div>

          <section className="surface-card p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-deep-navy">
              Hero &amp; Who We Are Copy
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Hero Eyebrow"
                value={editorial.heroEyebrow}
                onChange={(e) =>
                  setEditorial((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                }
              />
              <Input
                label="Hero Headline Accent"
                value={editorial.heroHeadlineAccent}
                onChange={(e) =>
                  setEditorial((prev) => ({
                    ...prev,
                    heroHeadlineAccent: e.target.value,
                  }))
                }
              />
              <Input
                label="Hero Headline Lead"
                value={editorial.heroHeadlineLead}
                onChange={(e) =>
                  setEditorial((prev) => ({
                    ...prev,
                    heroHeadlineLead: e.target.value,
                  }))
                }
              />
              <Input
                label="About Eyebrow"
                value={editorial.aboutEyebrow}
                onChange={(e) =>
                  setEditorial((prev) => ({ ...prev, aboutEyebrow: e.target.value }))
                }
              />
            </div>

            <div>
              <label
                htmlFor="hero-desc"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Hero Description
              </label>
              <textarea
                id="hero-desc"
                rows={2}
                value={editorial.heroDescription}
                onChange={(e) =>
                  setEditorial((prev) => ({
                    ...prev,
                    heroDescription: e.target.value,
                  }))
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
            </div>

            <Input
              label="About Heading"
              value={editorial.aboutHeading}
              onChange={(e) =>
                setEditorial((prev) => ({ ...prev, aboutHeading: e.target.value }))
              }
            />

            <div>
              <label
                htmlFor="about-desc"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                About Overview
              </label>
              <textarea
                id="about-desc"
                rows={3}
                value={editorial.aboutDescription}
                onChange={(e) =>
                  setEditorial((prev) => ({
                    ...prev,
                    aboutDescription: e.target.value,
                  }))
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="story-intro"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Our Story Section Intro
              </label>
              <textarea
                id="story-intro"
                rows={2}
                value={editorial.storyIntro}
                onChange={(e) =>
                  setEditorial((prev) => ({ ...prev, storyIntro: e.target.value }))
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
            </div>
          </section>

          {/* Story Timeline Milestones */}
          <section className="surface-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-deep-navy">
                  Our Story Milestones
                </h2>
                <p className="text-xs text-muted">
                  Edit the chronological chapters rendered on your homepage timeline.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={handleAddMilestone}
              >
                Add Milestone
              </Button>
            </div>

            <div className="space-y-4">
              {editorial.milestones.map((milestone, idx) => (
                <div
                  key={milestone.id}
                  className="rounded-[12px] border border-sand bg-beige/35 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                      Milestone {idx + 1}
                    </span>
                    {editorial.milestones.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setDeleteMilestoneIndex(idx)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-error hover:underline"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Input
                      label="Year / Date"
                      value={milestone.year}
                      onChange={(e) =>
                        setEditorial((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((m, i) =>
                            i === idx ? { ...m, year: e.target.value } : m,
                          ),
                        }))
                      }
                    />
                    <Input
                      label="Phase Label"
                      value={milestone.phase}
                      onChange={(e) =>
                        setEditorial((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((m, i) =>
                            i === idx ? { ...m, phase: e.target.value } : m,
                          ),
                        }))
                      }
                    />
                    <Input
                      label="Title"
                      value={milestone.title}
                      onChange={(e) =>
                        setEditorial((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((m, i) =>
                            i === idx ? { ...m, title: e.target.value } : m,
                          ),
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`milestone-desc-${idx}`}
                      className="mb-1 block text-xs font-medium text-deep-navy"
                    >
                      Milestone Story
                    </label>
                    <textarea
                      id={`milestone-desc-${idx}`}
                      rows={2}
                      value={milestone.description}
                      onChange={(e) =>
                        setEditorial((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((m, i) =>
                            i === idx
                              ? { ...m, description: e.target.value }
                              : m,
                          ),
                        }))
                      }
                      className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2 text-sm text-deep-navy focus:border-navy focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end border-t border-sand pt-4">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={unconfigured || editorialSchemaMissing}
                isLoading={isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Website Content
              </Button>
            </div>
          </section>
        </form>
      )}

      <AdminModal
        isOpen={isStudioModalOpen}
        onClose={() => !isPending && setIsStudioModalOpen(false)}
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
            placeholder="e.g., Main Conservatory & Recital Room"
          />

          <Input
            label="Subheading"
            value={studioForm.subheading}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, subheading: e.target.value }))
            }
            placeholder="e.g., Acoustic Showcase Space"
          />

          <div>
            <label
              htmlFor="studio-desc"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Description
            </label>
            <textarea
              id="studio-desc"
              rows={4}
              value={studioForm.description}
              onChange={(e) =>
                setStudioForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <Input
            label="Thumbnail Path or Image URL"
            value={studioForm.thumbnail_url}
            onChange={(e) =>
              setStudioForm((prev) => ({
                ...prev,
                thumbnail_url: e.target.value,
              }))
            }
            placeholder="/images/studio/studio-recital-hall.webp"
          />

          <Input
            label="Optional External Link"
            value={studioForm.link}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, link: e.target.value }))
            }
            placeholder="https://..."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-deep-navy">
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
                <span>Publish on website</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending}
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

      <ConfirmDialog
        isOpen={Boolean(deleteStudioTarget)}
        title={`Delete "${deleteStudioTarget?.header ?? ""}"?`}
        description="This permanently deletes the studio space from Supabase."
        confirmLabel="Delete Space"
        isLoading={isPending}
        onConfirm={handleDeleteStudio}
        onCancel={() => setDeleteStudioTarget(null)}
      />

      <ConfirmDialog
        isOpen={deleteMilestoneIndex !== null}
        title="Remove timeline milestone?"
        description="This removes the milestone from your draft list. Remember to click Save Website Content afterward to persist changes."
        confirmLabel="Remove Milestone"
        isLoading={false}
        onConfirm={handleConfirmRemoveMilestone}
        onCancel={() => setDeleteMilestoneIndex(null)}
      />
    </div>
  );
}
