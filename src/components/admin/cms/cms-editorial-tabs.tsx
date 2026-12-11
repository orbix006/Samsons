"use client";

import { useState, useTransition, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  FolderOpen,
  Globe,
  MonitorPlay,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
  ConfirmDialog,
  ErrorBanner,
  StatusBadge,
} from "@/components/admin";
import {
  isNextImageConfiguredSrc,
  MediaPickerModal,
  uploadCmsFileToStorage,
} from "@/components/admin/cms/media-library-panel";
import { SiteFooter } from "@/components/layout/site-footer";
import { AboutAnimatedContent } from "@/components/sections/about-animated-content";
import { HeroSection } from "@/components/sections/hero-section";
import { StoryTimeline } from "@/components/sections/story-timeline";
import { Button, Input } from "@/components/ui";
import {
  saveCmsSectionAction,
  setCmsSectionPublishAction,
} from "@/lib/admin/actions";
import {
  toPublicStoryMilestones,
  type CmsAboutContent,
  type CmsFooterContent,
  type CmsHomepageContent,
  type CmsSectionKey,
  type CmsStoryContent,
} from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";
import type { MediaSectionTag } from "@/lib/schemas/admin";
import type {
  AdminCmsSectionRecord,
  MediaLibraryRow,
} from "@/lib/supabase/admin-queries";

interface CmsSectionToolbarProps {
  sectionKey: CmsSectionKey;
  hasDbRow: boolean;
  isPublished: boolean;
  updatedAt: string | null;
  unconfigured: boolean;
  schemaMissing: boolean;
  isPending: boolean;
  onPreview: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onUnpublishConfirmed: () => void;
}

export function CmsSectionToolbar({
  hasDbRow,
  isPublished,
  unconfigured,
  schemaMissing,
  isPending,
  onPreview,
  onSaveDraft,
  onPublish,
  onUnpublishConfirmed,
}: CmsSectionToolbarProps) {
  const [confirmUnpublishOpen, setConfirmUnpublishOpen] = useState(false);

  return (
    <>
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <StatusBadge
            tone={isPublished ? "active" : "inactive"}
            label={
              isPublished
                ? "Published Live"
                : hasDbRow
                  ? "Saved Draft (Hidden)"
                  : "Site Default (Not Saved Yet)"
            }
          />
          <span className="text-muted">
            {isPublished
              ? "Changes are visible on the public Samson website."
              : "Drafts stay private until you publish them."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<MonitorPlay className="h-4 w-4" />}
            onClick={onPreview}
          >
            Preview
          </Button>

          {isPublished && hasDbRow ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending || unconfigured || schemaMissing}
              leftIcon={<EyeOff className="h-4 w-4" />}
              onClick={() => setConfirmUnpublishOpen(true)}
            >
              Unpublish
            </Button>
          ) : null}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending || unconfigured || schemaMissing}
            isLoading={isPending}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={onSaveDraft}
          >
            Save as Draft
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isPending || unconfigured || schemaMissing}
            isLoading={isPending}
            leftIcon={<Globe className="h-4 w-4" />}
            onClick={onPublish}
          >
            Publish
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmUnpublishOpen}
        title="Unpublish this section?"
        description="Your draft copy stays saved in Supabase, while the public website reverts to the previous published or default presentation."
        confirmLabel="Unpublish"
        tone="default"
        isLoading={isPending}
        onConfirm={() => {
          setConfirmUnpublishOpen(false);
          onUnpublishConfirmed();
        }}
        onCancel={() => setConfirmUnpublishOpen(false)}
      />
    </>
  );
}

function ImageFieldRow({
  label,
  src,
  alt,
  folder,
  sectionTag,
  mediaLibrary,
  onChangeSrc,
  onChangeAlt,
  onRemove,
  extraActions,
}: {
  label: string;
  src: string;
  alt: string;
  folder: "homepage" | "about" | "story" | "studio";
  sectionTag: MediaSectionTag;
  mediaLibrary: MediaLibraryRow[];
  onChangeSrc: (val: string) => void;
  onChangeAlt: (val: string) => void;
  onRemove?: () => void;
  extraActions?: ReactNode;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsUploading(true);
    try {
      const res = await uploadCmsFileToStorage(file, folder);
      onChangeSrc(res.url);
      if (!alt.trim()) {
        onChangeAlt(file.name.replace(/\.[^.]+$/, ""));
      }
      toast.success("Image uploaded to Supabase Storage.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="rounded-[12px] border border-sand bg-beige/30 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
          {label}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {extraActions}
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige">
            <Upload aria-hidden="true" className="h-3 w-3" />
            <span>{isUploading ? "Uploading..." : "Upload"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => void handleUpload(e)}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sand bg-surface-elevated px-2.5 py-1 text-xs font-medium text-deep-navy hover:bg-beige"
          >
            <FolderOpen aria-hidden="true" className="h-3 w-3" />
            <span>Media Library</span>
          </button>
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${label}`}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-sand bg-surface-elevated text-error hover:bg-error/10"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] border border-sand bg-cream sm:col-span-3">
          {src ? (
            <Image
              src={src}
              alt={alt || label}
              fill
              unoptimized={!isNextImageConfiguredSrc(src)}
              sizes="180px"
              className="object-cover"
            />
          ) : null}
        </div>

        <div className="space-y-2 sm:col-span-9">
          <Input
            label="Image URL / Path"
            value={src}
            onChange={(e) => onChangeSrc(e.target.value)}
            placeholder="/images/... or https://..."
          />
          <Input
            label="Alt Description"
            value={alt}
            onChange={(e) => onChangeAlt(e.target.value)}
            placeholder="Accessibility description"
          />
        </div>
      </div>

      <MediaPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        mediaLibrary={mediaLibrary}
        defaultSectionTag={sectionTag}
        onSelect={({ url, alt: chosenAlt }) => {
          onChangeSrc(url);
          if (!alt.trim() && chosenAlt) {
            onChangeAlt(chosenAlt);
          }
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               1. Homepage Tab                              */
/* -------------------------------------------------------------------------- */

export function HomepageTab({
  record,
  mediaLibrary,
  unconfigured,
  schemaMissing,
}: {
  record: AdminCmsSectionRecord<CmsHomepageContent>;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
  schemaMissing: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<CmsHomepageContent>(record.content);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (publish: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await saveCmsSectionAction("homepage", form, publish);
      if (!res.ok) {
        setError(res.error ?? "Unable to save Homepage content.");
        return;
      }
      toast.success(res.message ?? "Saved.");
      router.refresh();
    });
  };

  const handleUnpublish = () => {
    startTransition(async () => {
      const res = await setCmsSectionPublishAction("homepage", false);
      if (!res.ok) {
        setError(res.error ?? "Unable to unpublish Homepage.");
        return;
      }
      toast.success(res.message ?? "Unpublished.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <CmsSectionToolbar
        sectionKey="homepage"
        hasDbRow={record.hasDbRow}
        isPublished={record.isPublished}
        updatedAt={record.updatedAt}
        unconfigured={unconfigured}
        schemaMissing={schemaMissing}
        isPending={isPending}
        onPreview={() => setPreviewOpen(true)}
        onSaveDraft={() => handleSave(false)}
        onPublish={() => handleSave(true)}
        onUnpublishConfirmed={handleUnpublish}
      />

      {error ? <ErrorBanner title="Validation Error" message={error} /> : null}

      <section className="surface-card p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-deep-navy">
          Headline, Subtitle &amp; Description
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Subtitle / Eyebrow"
            value={form.eyebrow}
            onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
          />
          <Input
            label="Headline Line 1"
            value={form.headlineLine1}
            onChange={(e) => setForm({ ...form, headlineLine1: e.target.value })}
          />
          <Input
            label="Headline Line 2"
            value={form.headlineLine2}
            onChange={(e) => setForm({ ...form, headlineLine2: e.target.value })}
          />
          <Input
            label="Accent Phrase (Italic Gold)"
            value={form.headlineAccent}
            onChange={(e) =>
              setForm({ ...form, headlineAccent: e.target.value })
            }
          />
        </div>

        <div>
          <label
            htmlFor="cms-hero-description"
            className="mb-1.5 block text-sm font-medium text-deep-navy"
          >
            Hero Description
          </label>
          <textarea
            id="cms-hero-description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
          />
        </div>
      </section>

      <section className="surface-card p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-deep-navy">
          Call-to-Action Buttons
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Primary CTA Text"
            value={form.primaryCtaText}
            onChange={(e) =>
              setForm({ ...form, primaryCtaText: e.target.value })
            }
          />
          <Input
            label="Primary CTA Link"
            value={form.primaryCtaHref}
            onChange={(e) =>
              setForm({ ...form, primaryCtaHref: e.target.value })
            }
            placeholder="#classes or /... or https://..."
          />
          <Input
            label="Secondary CTA Text"
            value={form.secondaryCtaText}
            onChange={(e) =>
              setForm({ ...form, secondaryCtaText: e.target.value })
            }
          />
          <Input
            label="Secondary CTA Link"
            value={form.secondaryCtaHref}
            onChange={(e) =>
              setForm({ ...form, secondaryCtaHref: e.target.value })
            }
            placeholder="#contact or /... or https://..."
          />
        </div>
      </section>

      <section className="surface-card p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-deep-navy">
          Featured Conservatory Image &amp; Link
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Featured Card Label"
            value={form.featuredTitle}
            onChange={(e) =>
              setForm({ ...form, featuredTitle: e.target.value })
            }
          />
          <Input
            label="Featured Card Title"
            value={form.featuredSubtitle}
            onChange={(e) =>
              setForm({ ...form, featuredSubtitle: e.target.value })
            }
          />
          <Input
            label="Featured Card Link"
            value={form.featuredLink}
            onChange={(e) => setForm({ ...form, featuredLink: e.target.value })}
          />
        </div>

        <ImageFieldRow
          label="Featured Arched Conservatory Photo"
          src={form.featuredImage}
          alt={form.featuredImageAlt}
          folder="homepage"
          sectionTag="homepage"
          mediaLibrary={mediaLibrary}
          onChangeSrc={(featuredImage) => setForm({ ...form, featuredImage })}
          onChangeAlt={(featuredImageAlt) =>
            setForm({ ...form, featuredImageAlt })
          }
        />
      </section>

      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold text-deep-navy">
              Background Slider Images
            </h3>
            <p className="text-xs text-muted">
              Cinematic Ken Burns backdrop images behind the Hero section.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={form.backgroundImages.length >= 8}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() =>
              setForm({
                ...form,
                backgroundImages: [
                  ...form.backgroundImages,
                  { src: "", alt: "" },
                ],
              })
            }
          >
            Add Background Slide
          </Button>
        </div>

        <div className="space-y-3">
          {form.backgroundImages.map((img, idx) => (
            <ImageFieldRow
              key={`hero-bg-${idx}`}
              label={`Background Slide ${idx + 1}`}
              src={img.src}
              alt={img.alt}
              folder="homepage"
              sectionTag="homepage"
              mediaLibrary={mediaLibrary}
              onChangeSrc={(src) =>
                setForm({
                  ...form,
                  backgroundImages: form.backgroundImages.map((item, i) =>
                    i === idx ? { ...item, src } : item,
                  ),
                })
              }
              onChangeAlt={(alt) =>
                setForm({
                  ...form,
                  backgroundImages: form.backgroundImages.map((item, i) =>
                    i === idx ? { ...item, alt } : item,
                  ),
                })
              }
              onRemove={
                form.backgroundImages.length > 1
                  ? () =>
                      setForm({
                        ...form,
                        backgroundImages: form.backgroundImages.filter(
                          (_, i) => i !== idx,
                        ),
                      })
                  : undefined
              }
            />
          ))}
        </div>
      </section>

      <AdminModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Homepage Hero Preview"
        description="Live rendering using the Samson HeroSection layout."
        size="lg"
      >
        <div className="max-h-[72vh] overflow-y-auto rounded-[12px] border border-sand">
          <HeroSection content={form} />
        </div>
      </AdminModal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               2. About Us Tab                              */
/* -------------------------------------------------------------------------- */

export function AboutUsTab({
  record,
  mediaLibrary,
  unconfigured,
  schemaMissing,
}: {
  record: AdminCmsSectionRecord<CmsAboutContent>;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
  schemaMissing: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<CmsAboutContent>(record.content);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (publish: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await saveCmsSectionAction("about_us", form, publish);
      if (!res.ok) {
        setError(res.error ?? "Unable to save About Us.");
        return;
      }
      toast.success(res.message ?? "Saved.");
      router.refresh();
    });
  };

  const handleUnpublish = () => {
    startTransition(async () => {
      const res = await setCmsSectionPublishAction("about_us", false);
      if (!res.ok) {
        setError(res.error ?? "Unable to unpublish About Us.");
        return;
      }
      toast.success(res.message ?? "Unpublished.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <CmsSectionToolbar
        sectionKey="about_us"
        hasDbRow={record.hasDbRow}
        isPublished={record.isPublished}
        updatedAt={record.updatedAt}
        unconfigured={unconfigured}
        schemaMissing={schemaMissing}
        isPending={isPending}
        onPreview={() => setPreviewOpen(true)}
        onSaveDraft={() => handleSave(false)}
        onPublish={() => handleSave(true)}
        onUnpublishConfirmed={handleUnpublish}
      />

      {error ? <ErrorBanner title="Validation Error" message={error} /> : null}

      <section className="surface-card p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-deep-navy">
          Heading &amp; Supporting Copy
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Eyebrow"
            value={form.eyebrow}
            onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
          />
          <Input
            label="Heading Line 1"
            value={form.headingLine1}
            onChange={(e) => setForm({ ...form, headingLine1: e.target.value })}
          />
          <Input
            label="Accent Word"
            value={form.headingAccent}
            onChange={(e) => setForm({ ...form, headingAccent: e.target.value })}
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-deep-navy">
              Description &amp; Supporting Paragraphs
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={form.paragraphs.length >= 6}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setForm({ ...form, paragraphs: [...form.paragraphs, ""] })
              }
            >
              Add Paragraph
            </Button>
          </div>

          {form.paragraphs.map((p, idx) => (
            <div key={`about-p-${idx}`} className="flex gap-2 items-start">
              <textarea
                rows={3}
                value={p}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paragraphs: form.paragraphs.map((item, i) =>
                      i === idx ? e.target.value : item,
                    ),
                  })
                }
                aria-label={`About Us paragraph ${idx + 1}`}
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
              {form.paragraphs.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      paragraphs: form.paragraphs.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label={`Remove paragraph ${idx + 1}`}
                  className="mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold text-deep-navy">
              Editorial Collage Images (Up to 3 Frames)
            </h3>
            <p className="text-xs text-muted">
              Primary tall portrait, overlapping landscape detail, and study desk accent.
            </p>
          </div>
          {form.images.length < 3 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setForm({
                  ...form,
                  images: [...form.images, { src: "", alt: "" }],
                })
              }
            >
              Add Collage Frame
            </Button>
          ) : null}
        </div>

        <div className="space-y-3">
          {form.images.map((img, idx) => (
            <ImageFieldRow
              key={`about-img-${idx}`}
              label={`Collage Frame ${idx + 1}`}
              src={img.src}
              alt={img.alt}
              folder="about"
              sectionTag="about"
              mediaLibrary={mediaLibrary}
              onChangeSrc={(src) =>
                setForm({
                  ...form,
                  images: form.images.map((item, i) =>
                    i === idx ? { ...item, src } : item,
                  ),
                })
              }
              onChangeAlt={(alt) =>
                setForm({
                  ...form,
                  images: form.images.map((item, i) =>
                    i === idx ? { ...item, alt } : item,
                  ),
                })
              }
              onRemove={
                form.images.length > 1
                  ? () =>
                      setForm({
                        ...form,
                        images: form.images.filter((_, i) => i !== idx),
                      })
                  : undefined
              }
            />
          ))}
        </div>
      </section>

      <AdminModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="About Us Preview"
        description="Live rendering using the Samson AboutAnimatedContent collage layout."
        size="lg"
      >
        <div className="max-h-[72vh] overflow-y-auto rounded-[12px] border border-sand academy-surface-cream p-6">
          <AboutAnimatedContent academyName={siteConfig.name} content={form} />
        </div>
      </AdminModal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              3. Our Story Tab                              */
/* -------------------------------------------------------------------------- */

export function OurStoryTab({
  record,
  mediaLibrary,
  unconfigured,
  schemaMissing,
}: {
  record: AdminCmsSectionRecord<CmsStoryContent>;
  mediaLibrary: MediaLibraryRow[];
  unconfigured: boolean;
  schemaMissing: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<CmsStoryContent>(record.content);
  const [error, setError] = useState<string | null>(null);
  const [deleteMilestoneIndex, setDeleteMilestoneIndex] = useState<
    number | null
  >(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (publish: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await saveCmsSectionAction("our_story", form, publish);
      if (!res.ok) {
        setError(res.error ?? "Unable to save Our Story.");
        return;
      }
      toast.success(res.message ?? "Saved.");
      router.refresh();
    });
  };

  const handleUnpublish = () => {
    startTransition(async () => {
      const res = await setCmsSectionPublishAction("our_story", false);
      if (!res.ok) {
        setError(res.error ?? "Unable to unpublish Our Story.");
        return;
      }
      toast.success(res.message ?? "Unpublished.");
      router.refresh();
    });
  };

  const handleMoveMilestone = (index: number, direction: -1 | 1) => {
    const swap = index + direction;
    if (swap < 0 || swap >= form.milestones.length) return;
    const next = [...form.milestones];
    [next[index], next[swap]] = [next[swap], next[index]];
    setForm({ ...form, milestones: next });
  };

  return (
    <div className="space-y-6">
      <CmsSectionToolbar
        sectionKey="our_story"
        hasDbRow={record.hasDbRow}
        isPublished={record.isPublished}
        updatedAt={record.updatedAt}
        unconfigured={unconfigured}
        schemaMissing={schemaMissing}
        isPending={isPending}
        onPreview={() => setPreviewOpen(true)}
        onSaveDraft={() => handleSave(false)}
        onPublish={() => handleSave(true)}
        onUnpublishConfirmed={handleUnpublish}
      />

      {error ? <ErrorBanner title="Validation Error" message={error} /> : null}

      <section className="surface-card p-6 space-y-4">
        <Input
          label="Story Section Heading"
          value={form.heading}
          onChange={(e) => setForm({ ...form, heading: e.target.value })}
        />
        <div>
          <label
            htmlFor="cms-story-intro"
            className="mb-1.5 block text-sm font-medium text-deep-navy"
          >
            Introduction Copy
          </label>
          <textarea
            id="cms-story-intro"
            rows={2}
            value={form.intro}
            onChange={(e) => setForm({ ...form, intro: e.target.value })}
            className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
          />
        </div>
      </section>

      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold text-deep-navy">
              Timeline Entries ({form.milestones.length})
            </h3>
            <p className="text-xs text-muted">
              Add, edit, rearrange order, attach imagery, or delete milestones.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={form.milestones.length >= 16}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() =>
              setForm({
                ...form,
                milestones: [
                  ...form.milestones,
                  {
                    id: `milestone-${Date.now()}`,
                    year: "Milestone",
                    phase: "Chapter",
                    title: "New Chapter",
                    description:
                      "Describe this milestone in the Samson Music Academy journey.",
                  },
                ],
              })
            }
          >
            Add Timeline Entry
          </Button>
        </div>

        <div className="space-y-4">
          {form.milestones.map((milestone, idx) => (
            <div
              key={milestone.id}
              className="rounded-[12px] border border-sand bg-beige/25 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                  Entry {idx + 1} · {milestone.title || "Untitled"}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveMilestone(idx, -1)}
                    aria-label={`Move entry ${idx + 1} up`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === form.milestones.length - 1}
                    onClick={() => handleMoveMilestone(idx, 1)}
                    aria-label={`Move entry ${idx + 1} down`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  {form.milestones.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setDeleteMilestoneIndex(idx)}
                      aria-label={`Delete entry ${idx + 1}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Year / Chapter Badge"
                  value={milestone.year}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      milestones: form.milestones.map((m, i) =>
                        i === idx ? { ...m, year: e.target.value } : m,
                      ),
                    })
                  }
                />
                <Input
                  label="Phase Label"
                  value={milestone.phase}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      milestones: form.milestones.map((m, i) =>
                        i === idx ? { ...m, phase: e.target.value } : m,
                      ),
                    })
                  }
                />
                <Input
                  label="Entry Title"
                  value={milestone.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      milestones: form.milestones.map((m, i) =>
                        i === idx ? { ...m, title: e.target.value } : m,
                      ),
                    })
                  }
                />
              </div>

              <textarea
                rows={2}
                value={milestone.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    milestones: form.milestones.map((m, i) =>
                      i === idx ? { ...m, description: e.target.value } : m,
                    ),
                  })
                }
                aria-label={`Story text for entry ${idx + 1}`}
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />

              <ImageFieldRow
                label="Milestone Image (Optional)"
                src={milestone.imageSrc ?? ""}
                alt={milestone.imageAlt ?? ""}
                folder="story"
                sectionTag="story"
                mediaLibrary={mediaLibrary}
                onChangeSrc={(imageSrc) =>
                  setForm({
                    ...form,
                    milestones: form.milestones.map((m, i) =>
                      i === idx ? { ...m, imageSrc } : m,
                    ),
                  })
                }
                onChangeAlt={(imageAlt) =>
                  setForm({
                    ...form,
                    milestones: form.milestones.map((m, i) =>
                      i === idx ? { ...m, imageAlt } : m,
                    ),
                  })
                }
              />
            </div>
          ))}
        </div>
      </section>

      <AdminModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Our Story Timeline Preview"
        description="Live rendering using the Samson StoryTimeline component."
        size="lg"
      >
        <div className="max-h-[72vh] overflow-y-auto rounded-[12px] border border-sand academy-surface-cream p-6">
          <div className="mb-8 text-center">
            <h3 className="font-serif text-3xl font-semibold text-deep-navy">
              {form.heading}
            </h3>
            <p className="mt-2 text-sm text-muted">{form.intro}</p>
          </div>
          <StoryTimeline milestones={toPublicStoryMilestones(form.milestones)} />
        </div>
      </AdminModal>

      <ConfirmDialog
        isOpen={deleteMilestoneIndex !== null}
        title="Delete timeline entry?"
        description="This removes the entry from your draft list. Click Save as Draft or Publish afterward to persist."
        confirmLabel="Delete Entry"
        isLoading={false}
        onConfirm={() => {
          if (deleteMilestoneIndex === null) return;
          setForm({
            ...form,
            milestones: form.milestones.filter(
              (_, i) => i !== deleteMilestoneIndex,
            ),
          });
          setDeleteMilestoneIndex(null);
        }}
        onCancel={() => setDeleteMilestoneIndex(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                6. Footer Tab                               */
/* -------------------------------------------------------------------------- */

export function FooterTab({
  record,
  unconfigured,
  schemaMissing,
}: {
  record: AdminCmsSectionRecord<CmsFooterContent>;
  unconfigured: boolean;
  schemaMissing: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<CmsFooterContent>(record.content);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (publish: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await saveCmsSectionAction("footer", form, publish);
      if (!res.ok) {
        setError(res.error ?? "Unable to save Footer settings.");
        return;
      }
      toast.success(res.message ?? "Saved.");
      router.refresh();
    });
  };

  const handleUnpublish = () => {
    startTransition(async () => {
      const res = await setCmsSectionPublishAction("footer", false);
      if (!res.ok) {
        setError(res.error ?? "Unable to unpublish Footer.");
        return;
      }
      toast.success(res.message ?? "Unpublished.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <CmsSectionToolbar
        sectionKey="footer"
        hasDbRow={record.hasDbRow}
        isPublished={record.isPublished}
        updatedAt={record.updatedAt}
        unconfigured={unconfigured}
        schemaMissing={schemaMissing}
        isPending={isPending}
        onPreview={() => setPreviewOpen(true)}
        onSaveDraft={() => handleSave(false)}
        onPublish={() => handleSave(true)}
        onUnpublishConfirmed={handleUnpublish}
      />

      {error ? <ErrorBanner title="Validation Error" message={error} /> : null}

      <section className="surface-card p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-deep-navy">
          Footer Description &amp; Copyright
        </h3>

        <div>
          <label
            htmlFor="cms-footer-desc"
            className="mb-1.5 block text-sm font-medium text-deep-navy"
          >
            Academy Footer Description
          </label>
          <textarea
            id="cms-footer-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
          />
        </div>

        <Input
          label="Copyright Text"
          value={form.copyrightText}
          onChange={(e) => setForm({ ...form, copyrightText: e.target.value })}
          placeholder="© 2026 Samson Music Academy. All rights reserved."
        />
      </section>

      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold text-deep-navy">
              Supporting Footer Links
            </h3>
            <p className="text-xs text-muted">
              Additional legal, resource, or policy links rendered beside Terms &amp; Privacy.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={form.supportingLinks.length >= 8}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() =>
              setForm({
                ...form,
                supportingLinks: [
                  ...form.supportingLinks,
                  { label: "", href: "#" },
                ],
              })
            }
          >
            Add Supporting Link
          </Button>
        </div>

        {form.supportingLinks.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-sand bg-beige/30 p-4 text-xs text-muted">
            No extra supporting links added (Terms of Service and Privacy Policy remain active).
          </p>
        ) : (
          <div className="space-y-3">
            {form.supportingLinks.map((link, idx) => (
              <div
                key={`footer-link-${idx}`}
                className="grid grid-cols-1 gap-3 rounded-[10px] border border-sand bg-beige/25 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-5">
                  <Input
                    label="Link Label"
                    value={link.label}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        supportingLinks: form.supportingLinks.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder="e.g., Recital Calendar"
                  />
                </div>
                <div className="sm:col-span-6">
                  <Input
                    label="Destination URL or #Anchor"
                    value={link.href}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        supportingLinks: form.supportingLinks.map((item, i) =>
                          i === idx ? { ...item, href: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder="#gallery or /... or https://..."
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        supportingLinks: form.supportingLinks.filter(
                          (_, i) => i !== idx,
                        ),
                      })
                    }
                    aria-label={`Remove supporting link ${idx + 1}`}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AdminModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Footer Preview"
        description="Live rendering using the Samson SiteFooter component."
        size="lg"
      >
        <div className="max-h-[72vh] overflow-y-auto rounded-[12px] border border-sand">
          <SiteFooter footerOverrides={form} />
        </div>
      </AdminModal>
    </div>
  );
}
