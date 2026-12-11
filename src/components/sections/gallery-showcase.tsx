"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Play,
  Video,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SectionHeading } from "@/components/ui";
import { SectionStatePanel } from "@/components/ui/section-state-panel";
import { useAccessibleModal } from "@/hooks";
import {
  getInstagramReelEmbedUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  type PublicGalleryItem,
} from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface GalleryShowcaseProps {
  items: PublicGalleryItem[];
  hasError?: boolean;
  mode?: "homepage" | "page";
}

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

function resolveCardPoster(item: PublicGalleryItem): string | null {
  if (item.thumbnailUrl) return item.thumbnailUrl;
  if (item.mediaType === "image") return item.mediaUrl;
  if (item.mediaType === "youtube") return getYouTubeThumbnailUrl(item.mediaUrl);
  return null;
}

const MEDIA_BADGE_LABELS: Record<PublicGalleryItem["mediaType"], string> = {
  image: "Photo",
  video_upload: "Performance Video",
  youtube: "YouTube",
  instagram_reel: "Instagram Reel",
};

const MAX_HOMEPAGE_VIDEOS = 3;

export function GalleryShowcase({
  items,
  hasError = false,
  mode = "homepage",
}: GalleryShowcaseProps) {
  const [filter, setFilter] = useState<
    "all" | PublicGalleryItem["mediaType"]
  >("all");
  const [activeItem, setActiveItem] = useState<PublicGalleryItem | null>(null);
  const [failedMediaIds, setFailedMediaIds] = useState<Record<string, boolean>>({});
  const modalRef = useRef<HTMLDivElement>(null);

  useAccessibleModal({
    isOpen: Boolean(activeItem),
    onClose: () => setActiveItem(null),
    dialogRef: modalRef,
  });

  // On homepage: enforce a strict cap of 3 performance videos
  const displayedSource = useMemo(() => {
    if (mode === "page") return items;

    let videoCount = 0;
    const capped: PublicGalleryItem[] = [];
    for (const item of items) {
      const isVideo = item.mediaType !== "image";
      if (isVideo) {
        if (videoCount >= MAX_HOMEPAGE_VIDEOS) continue;
        videoCount += 1;
      }
      capped.push(item);
      if (capped.length >= 6) break;
    }
    return capped;
  }, [items, mode]);

  const totalVideoCount = useMemo(
    () => items.filter((item) => item.mediaType !== "image").length,
    [items],
  );

  const showViewAll =
    mode === "homepage" &&
    (items.length > 3 || totalVideoCount > MAX_HOMEPAGE_VIDEOS);

  const filteredItems = useMemo(() => {
    if (filter === "all") return displayedSource;
    return displayedSource.filter((item) => item.mediaType === filter);
  }, [displayedSource, filter]);

  const availableTypes = useMemo(() => {
    const present = new Set(displayedSource.map((item) => item.mediaType));
    return (
      ["image", "video_upload", "youtube", "instagram_reel"] as const
    ).filter((type) => present.has(type));
  }, [displayedSource]);

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-beige py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-10 sm:space-y-12">
        {mode === "page" ? (
          <div className="space-y-6">
            <Link
              href={siteConfig.routes.home}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brown hover:text-deep-navy"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <SectionHeading
              as="h1"
              eyebrow="CLASSES & PERFORMANCES"
              title={
                <span id="gallery-heading">
                  Classes &amp;{" "}
                  <span className="italic font-medium text-brown">
                    Performances
                  </span>
                </span>
              }
              description="Complete archive of student recitals, faculty showcases, and recorded class performances."
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              as="h2"
              eyebrow="CLASSES & PERFORMANCES"
              title={
                <span id="gallery-heading">
                  Classes &amp;{" "}
                  <span className="italic font-medium text-brown">
                    Performances
                  </span>
                </span>
              }
              description="Recital highlights, conservatory performances, student reels, and studio sessions."
            />

            <div className="flex flex-wrap items-center gap-3">
              {availableTypes.length > 1 ? (
                <div
                  role="group"
                  aria-label="Filter class performances"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={cn(
                      "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                      filter === "all"
                        ? "bg-navy text-cream shadow-soft"
                        : "border border-sand bg-surface-elevated text-deep-navy hover:bg-cream",
                    )}
                  >
                    All ({displayedSource.length})
                  </button>
                  {availableTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFilter(type)}
                      className={cn(
                        "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                        filter === type
                          ? "bg-navy text-cream shadow-soft"
                          : "border border-sand bg-surface-elevated text-deep-navy hover:bg-cream",
                      )}
                    >
                      {MEDIA_BADGE_LABELS[type]}
                    </button>
                  ))}
                </div>
              ) : null}

              {showViewAll ? (
                <Link
                  href={siteConfig.routes.classesShowcase}
                  className="inline-flex items-center gap-2 rounded-full border border-navy bg-navy px-4 py-2 text-xs font-semibold text-cream shadow-soft transition-colors hover:bg-deep-navy"
                >
                  <span>View All Performances</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        )}

        {mode === "page" && availableTypes.length > 1 ? (
          <div
            role="group"
            aria-label="Filter class performances"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                filter === "all"
                  ? "bg-navy text-cream shadow-soft"
                  : "border border-sand bg-surface-elevated text-deep-navy hover:bg-cream",
              )}
            >
              All ({items.length})
            </button>
            {availableTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilter(type)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  filter === type
                    ? "bg-navy text-cream shadow-soft"
                    : "border border-sand bg-surface-elevated text-deep-navy hover:bg-cream",
                )}
              >
                {MEDIA_BADGE_LABELS[type]}
              </button>
            ))}
          </div>
        ) : null}

        {hasError ? (
          <SectionStatePanel
            variant="error"
            title="Unable to load performances and media"
            description="Unable to connect. Please check your internet connection and try again."
          />
        ) : items.length === 0 ? (
          <SectionStatePanel
            variant="empty"
            icon={Clapperboard}
            title="No media has been uploaded yet."
            description="Stay connected for upcoming performances, recitals, and studio highlights."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const poster = resolveCardPoster(item);
              const isVideoLike = item.mediaType !== "image";

              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-[14px] border border-sand bg-surface-elevated shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-elevated"
                >
                  <button
                    type="button"
                    onClick={() => setActiveItem(item)}
                    aria-label={`Open ${item.title}`}
                    className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-beige text-left focus-visible:outline-2 focus-visible:outline-navy"
                  >
                    {poster && !failedMediaIds[item.id] ? (
                      <Image
                        src={poster}
                        alt={item.title}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(poster)}
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw"
                        onError={() =>
                          setFailedMediaIds((prev) => ({
                            ...prev,
                            [item.id]: true,
                          }))
                        }
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : item.mediaType === "video_upload" &&
                      !failedMediaIds[item.id] ? (
                      <video
                        src={item.mediaUrl}
                        muted
                        playsInline
                        preload="metadata"
                        onError={() =>
                          setFailedMediaIds((prev) => ({
                            ...prev,
                            [item.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-navy to-deep-navy text-tan">
                        {item.mediaType === "instagram_reel" ? (
                          <Film aria-hidden="true" className="h-10 w-10" />
                        ) : item.mediaType === "image" ? (
                          <ImageIcon aria-hidden="true" className="h-9 w-9" />
                        ) : (
                          <Video aria-hidden="true" className="h-10 w-10" />
                        )}
                        {failedMediaIds[item.id] ? (
                          <span className="text-[11px] text-cream/75">
                            Media preview unavailable
                          </span>
                        ) : null}
                      </div>
                    )}

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C1629]/55 via-transparent to-transparent"
                    />

                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#FAF6EE]/30 bg-[#0C1629]/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF6EE]">
                      {item.mediaType === "image" ? (
                        <ImageIcon
                          aria-hidden="true"
                          className="h-3 w-3 text-tan"
                        />
                      ) : (
                        <Play aria-hidden="true" className="h-3 w-3 text-tan" />
                      )}
                      <span>{MEDIA_BADGE_LABELS[item.mediaType]}</span>
                    </span>

                    {isVideoLike ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-tan/70 bg-[#0C1629]/80 text-cream shadow-elevated transition-transform duration-200 group-hover:scale-110">
                          <Play className="ml-0.5 h-5 w-5 fill-current text-tan" />
                        </span>
                      </span>
                    ) : null}
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div>
                      {item.subheading || item.category ? (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                          {item.subheading || item.category}
                        </p>
                      ) : null}
                      <h3 className="mt-1 font-serif text-xl font-semibold text-deep-navy">
                        {item.title}
                      </h3>
                      {item.description ? (
                        <p className="mt-1.5 text-sm leading-relaxed text-muted line-clamp-2">
                          {item.description}
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveItem(item)}
                      className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-navy transition-colors hover:text-brown"
                    >
                      <span>View Performance</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Performance Modal */}
      {activeItem ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/75 p-4 backdrop-blur-[3px]"
          onClick={() => setActiveItem(null)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[16px] border border-sand bg-surface-elevated shadow-elevated focus:outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-sand px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brown">
                  {MEDIA_BADGE_LABELS[activeItem.mediaType]}
                  {activeItem.subheading ? ` · ${activeItem.subheading}` : ""}
                </p>
                <h3 className="truncate font-serif text-xl font-semibold text-deep-navy">
                  {activeItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close performance viewer"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sand bg-beige/70 text-deep-navy hover:bg-beige"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-[#0C1629]">
              {activeItem.mediaType === "image" ? (
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src={activeItem.mediaUrl}
                    alt={activeItem.title}
                    fill
                    unoptimized={!isNextImageConfiguredSrc(activeItem.mediaUrl)}
                    sizes="(min-width: 768px) 768px, 100vw"
                    className="object-contain"
                  />
                </div>
              ) : activeItem.mediaType === "video_upload" ? (
                <video
                  src={activeItem.mediaUrl}
                  poster={activeItem.thumbnailUrl ?? undefined}
                  controls
                  autoPlay
                  playsInline
                  className="aspect-video w-full bg-black"
                />
              ) : activeItem.mediaType === "youtube" ? (
                <iframe
                  src={getYouTubeEmbedUrl(activeItem.mediaUrl) ?? undefined}
                  title={activeItem.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="aspect-video w-full border-0"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 px-6 py-8 text-center">
                  {getInstagramReelEmbedUrl(activeItem.mediaUrl) ? (
                    <iframe
                      src={getInstagramReelEmbedUrl(activeItem.mediaUrl) ?? undefined}
                      title={activeItem.title}
                      className="h-[460px] w-full max-w-[360px] rounded-[12px] border border-sand/30 bg-white"
                    />
                  ) : null}
                  <a
                    href={activeItem.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-tan px-5 py-2 text-xs font-semibold text-[#0C1629]"
                  >
                    <span>Watch Reel on Instagram</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {activeItem.description ? (
              <div className="border-t border-sand bg-cream/60 px-5 py-4 text-sm leading-relaxed text-deep-navy">
                {activeItem.description}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
