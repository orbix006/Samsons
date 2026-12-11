"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Music,
  Play,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ContactEnquiryForm } from "@/components/forms/contact-enquiry-form";
import { LinkLeadCaptureModal } from "@/components/forms/link-lead-capture-modal";
import { SectionHeading } from "@/components/ui";
import { SectionStatePanel } from "@/components/ui/section-state-panel";
import { useAccessibleModal } from "@/hooks";
import type { CmsImageAssetRef, PublicEventItem } from "@/lib/cms/defaults";
import { siteConfig } from "@/lib/config/site";

export interface EventsShowcaseProps {
  events: PublicEventItem[];
  hasError?: boolean;
  instrumentOptions?: readonly string[];
  description?: string;
  supportingNote?: string;
  supportingImages?: CmsImageAssetRef[];
  mode?: "homepage" | "page";
}

const MAX_HOMEPAGE_EVENTS = 3;
const MAX_HOMEPAGE_EVENT_VIDEOS = 3;
const SUGGESTED_EVENT_CATEGORIES = [
  "Student Showcases",
  "Live Performances",
  "Musical Workshops",
  "Group Jam Sessions",
  "Special Celebrations",
] as const;

const DEFAULT_EVENTS_DESCRIPTION =
  "Music is meant to be shared.\n\nAt Samson's Music Academy, events and musical gatherings can become opportunities for students to showcase their progress, gain performance experience and celebrate their passion for music.\n\nFrom student performances to collaborative musical experiences, every event can create memories that last beyond the classroom.";

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

function EventImageCarousel({
  images,
  title,
  videoCount,
  onOpenModal,
}: {
  images: string[];
  title: string;
  videoCount: number;
  onOpenModal: () => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
  const safeIndex = images.length > 0 ? slideIdx % images.length : 0;
  const activeSrc = images[safeIndex] ?? null;

  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-sand bg-beige shadow-soft">
      {activeSrc && !brokenSlides[activeSrc] ? (
        <button
          type="button"
          onClick={onOpenModal}
          aria-label={`Open details for ${title}`}
          className="relative block h-full w-full cursor-pointer text-left"
        >
          <Image
            src={activeSrc}
            alt={title}
            fill
            unoptimized={!isNextImageConfiguredSrc(activeSrc)}
            sizes="(min-width: 1024px) 46vw, 100vw"
            onError={() =>
              setBrokenSlides((prev) => ({ ...prev, [activeSrc]: true }))
            }
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-beige to-sand/70 text-brown/70">
          <Music aria-hidden="true" className="h-12 w-12" />
          {activeSrc ? (
            <span className="text-xs text-muted">
              Event image preview unavailable
            </span>
          ) : null}
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep-navy/45 via-transparent to-transparent"
      />

      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
        {images.length > 1 ? (
          <span className="rounded-full border border-[#FAF6EE]/30 bg-[#0C1629]/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF6EE]">
            {safeIndex + 1} / {images.length} Photos
          </span>
        ) : null}
        {videoCount > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#FAF6EE]/30 bg-brown/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF6EE]">
            <Play aria-hidden="true" className="h-2.5 w-2.5 fill-current" />
            <span>
              {videoCount} Video{videoCount === 1 ? "" : "s"}
            </span>
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev - 1 + images.length) % images.length);
            }}
            aria-label="Previous event photo"
            className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#FAF6EE]/35 bg-[#0C1629]/75 text-cream shadow-soft transition-colors hover:bg-[#0C1629]"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev + 1) % images.length);
            }}
            aria-label="Next event photo"
            className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#FAF6EE]/35 bg-[#0C1629]/75 text-cream shadow-soft transition-colors hover:bg-[#0C1629]"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </>
      ) : null}
    </div>
  );
}

export function EventsShowcase({
  events,
  hasError = false,
  instrumentOptions = [],
  description = DEFAULT_EVENTS_DESCRIPTION,
  supportingNote,
  supportingImages = [],
  mode = "homepage",
}: EventsShowcaseProps) {
  const [activeEvent, setActiveEvent] = useState<PublicEventItem | null>(null);
  const [modalSlideIdx, setModalSlideIdx] = useState(0);
  const [trackedLinkTarget, setTrackedLinkTarget] = useState<{
    url: string;
    eventName: string;
  } | null>(null);
  const [inquiryEvent, setInquiryEvent] = useState<PublicEventItem | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const inquiryModalRef = useRef<HTMLDivElement>(null);

  useAccessibleModal({
    isOpen: Boolean(activeEvent) && !trackedLinkTarget && !inquiryEvent,
    onClose: () => setActiveEvent(null),
    dialogRef: modalRef,
  });

  useAccessibleModal({
    isOpen: Boolean(inquiryEvent),
    onClose: () => setInquiryEvent(null),
    dialogRef: inquiryModalRef,
  });

  const openModalForEvent = (ev: PublicEventItem) => {
    setModalSlideIdx(0);
    setActiveEvent(ev);
  };

  const visibleEvents = useMemo(
    () => (mode === "homepage" ? events.slice(0, MAX_HOMEPAGE_EVENTS) : events),
    [events, mode],
  );

  // Enforce a global cap of 3 rendered videos across the homepage section
  const eventVideosToRender = useMemo(() => {
    const map = new Map<string, string[]>();
    let budget =
      mode === "homepage" ? MAX_HOMEPAGE_EVENT_VIDEOS : Number.MAX_SAFE_INTEGER;

    for (const ev of visibleEvents) {
      if (budget <= 0 || ev.videos.length === 0) {
        map.set(ev.id, []);
        continue;
      }
      const allowed = ev.videos.slice(0, budget);
      budget -= allowed.length;
      map.set(ev.id, allowed);
    }
    return map;
  }, [visibleEvents, mode]);

  const totalVideosAcrossEvents = useMemo(
    () => events.reduce((acc, ev) => acc + ev.videos.length, 0),
    [events],
  );
  void totalVideosAcrossEvents;

  const activeImages = activeEvent?.images ?? [];
  const safeModalSlide =
    activeImages.length > 0 ? modalSlideIdx % activeImages.length : 0;

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="scroll-mt-24 border-t border-sand/60 academy-surface-cream py-20 sm:py-28 lg:py-32"
    >
      <div className="container-academy space-y-12 sm:space-y-16">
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
              eyebrow="LIFE BEYOND LESSONS"
              title={
                <span id="studio-heading">
                  The Stage Is Where Learning{" "}
                  <span className="italic font-medium text-brown">
                    Comes Alive.
                  </span>
                </span>
              }
              description={description}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              as="h2"
              eyebrow="LIFE BEYOND LESSONS"
              title={
                <span id="studio-heading">
                  The Stage Is Where Learning{" "}
                  <span className="italic font-medium text-brown">
                    Comes Alive.
                  </span>
                </span>
              }
              description={description}
            />

            <Link
              href={siteConfig.routes.events}
              className="inline-flex w-fit items-center gap-2 rounded-full border border-navy bg-navy px-5 py-2.5 text-xs font-semibold tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <span>Explore Our Events</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Event Category Themes */}
        <div
          aria-label="Event categories"
          className="flex flex-wrap items-center gap-2"
        >
          {SUGGESTED_EVENT_CATEGORIES.map((category) => (
            <span
              key={category}
              className="inline-flex items-center rounded-full border border-tan/45 bg-beige/70 px-3.5 py-1.5 text-xs font-medium text-deep-navy"
            >
              {category}
            </span>
          ))}
        </div>

        {supportingNote?.trim() ? (
          <p className="max-w-3xl rounded-[12px] border border-sand bg-beige/45 px-5 py-3.5 text-sm leading-relaxed text-deep-navy">
            {supportingNote}
          </p>
        ) : null}

        {hasError ? (
          <SectionStatePanel
            variant="error"
            title="Unable to load events"
            description="Unable to connect. Please check your internet connection and try again."
          />
        ) : events.length === 0 ? (
          <SectionStatePanel
            variant="empty"
            icon={CalendarDays}
            title="No events available at the moment."
            description="Stay connected for upcoming musical experiences."
          />
        ) : (
          <div className="space-y-16 sm:space-y-20">
            {visibleEvents.map((event, idx) => {
              const isImageRight = idx % 2 === 1;
              const inlineVideos = eventVideosToRender.get(event.id) ?? [];

              return (
                <article
                  key={event.id}
                  className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14"
                >
                  {/* Visual / Carousel Column */}
                  <div
                    className={
                      isImageRight ? "lg:col-span-6 lg:order-2" : "lg:col-span-6 lg:order-1"
                    }
                  >
                    <EventImageCarousel
                      images={event.images}
                      title={event.header}
                      videoCount={event.videos.length}
                      onOpenModal={() => openModalForEvent(event)}
                    />
                  </div>

                  {/* Editorial Details Column */}
                  <div
                    className={
                      isImageRight
                        ? "lg:col-span-6 lg:order-1 space-y-4"
                        : "lg:col-span-6 lg:order-2 space-y-4"
                    }
                  >
                    {event.subheading ? (
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brown">
                        {event.subheading}
                      </p>
                    ) : null}

                    <h3 className="font-serif text-3xl font-semibold leading-[1.12] tracking-tight text-deep-navy sm:text-4xl">
                      <button
                        type="button"
                        onClick={() => openModalForEvent(event)}
                        className="cursor-pointer text-left transition-colors hover:text-brown"
                      >
                        {event.header}
                      </button>
                    </h3>

                    {event.description ? (
                      <p className="text-base leading-relaxed text-muted line-clamp-3">
                        {event.description}
                      </p>
                    ) : null}

                    {event.bulletPoints.length > 0 ? (
                      <ul
                        aria-label={`${event.header} highlights`}
                        className="space-y-2 pt-1 text-sm text-deep-navy"
                      >
                        {event.bulletPoints.slice(0, 5).map((point, bpIdx) => (
                          <li key={bpIdx} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brown"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {inlineVideos.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                        {inlineVideos.map((vidUrl, vIdx) => (
                          <div
                            key={`${vidUrl}-${vIdx}`}
                            className="overflow-hidden rounded-[10px] border border-sand bg-[#0C1629]"
                          >
                            <video
                              src={vidUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="aspect-video w-full"
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => openModalForEvent(event)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-cream shadow-soft transition-colors hover:bg-deep-navy"
                      >
                        <span>View Event Details</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>

                      {event.safeLink ? (
                        <button
                          type="button"
                          onClick={() =>
                            setTrackedLinkTarget({
                              url: event.safeLink!,
                              eventName: event.header,
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-navy hover:text-brown"
                        >
                          <span>Book via External Link</span>
                          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {supportingImages.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 border-t border-sand pt-12 sm:grid-cols-2 lg:grid-cols-3">
            {supportingImages.map((img, idx) => (
              <figure
                key={`${img.src}-${idx}`}
                className="group overflow-hidden rounded-[14px] border border-sand bg-surface-elevated shadow-soft"
              >
                <div className="relative aspect-[16/10] w-full bg-beige">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    unoptimized={!isNextImageConfiguredSrc(img.src)}
                    sizes="(min-width: 1024px) 30vw, 50vw"
                    style={
                      img.objectPosition
                        ? { objectPosition: img.objectPosition }
                        : { objectPosition: "50% 20%" }
                    }
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="px-4 py-3 text-xs text-muted">
                  {img.alt}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </div>

      {/* Detailed Event Modal with Multi-Image Gallery & Video Player */}
      {activeEvent ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/75 p-4 backdrop-blur-[3px]"
          onClick={() => setActiveEvent(null)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeEvent.header}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[16px] border border-sand bg-surface-elevated shadow-elevated focus:outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-sand px-6 py-4">
              <div className="min-w-0">
                {activeEvent.subheading ? (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                    {activeEvent.subheading}
                  </p>
                ) : null}
                <h3 className="truncate font-serif text-2xl font-semibold text-deep-navy">
                  {activeEvent.header}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveEvent(null)}
                aria-label="Close event details"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sand bg-beige/70 text-deep-navy hover:bg-beige"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {activeImages.length > 0 ? (
              <div className="bg-[#0C1629] p-3">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px]">
                  <Image
                    src={activeImages[safeModalSlide]}
                    alt={`${activeEvent.header} photo ${safeModalSlide + 1}`}
                    fill
                    unoptimized={
                      !isNextImageConfiguredSrc(activeImages[safeModalSlide])
                    }
                    sizes="(min-width: 768px) 768px, 100vw"
                    className="object-contain"
                  />
                  {activeImages.length > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setModalSlideIdx(
                            (prev) =>
                              (prev - 1 + activeImages.length) %
                              activeImages.length,
                          )
                        }
                        aria-label="Previous image"
                        className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-sand/30 bg-[#0C1629]/80 text-cream hover:bg-[#0C1629]"
                      >
                        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setModalSlideIdx(
                            (prev) => (prev + 1) % activeImages.length,
                          )
                        }
                        aria-label="Next image"
                        className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-sand/30 bg-[#0C1629]/80 text-cream hover:bg-[#0C1629]"
                      >
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </>
                  ) : null}
                </div>

                {activeImages.length > 1 ? (
                  <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                    {activeImages.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setModalSlideIdx(idx)}
                        aria-label={`Select photo ${idx + 1}`}
                        className={
                          idx === safeModalSlide
                            ? "relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[6px] border-2 border-tan"
                            : "relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[6px] border border-sand/30 opacity-70 hover:opacity-100"
                        }
                      >
                        <Image
                          src={imgUrl}
                          alt={`Thumbnail ${idx + 1}`}
                          fill
                          unoptimized={!isNextImageConfiguredSrc(imgUrl)}
                          sizes="80px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-5 p-6">
              {activeEvent.description ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-deep-navy">
                  {activeEvent.description}
                </p>
              ) : null}

              {activeEvent.bulletPoints.length > 0 ? (
                <div className="rounded-[12px] border border-sand bg-cream/70 p-4">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                    Event Highlights
                  </p>
                  <ul className="space-y-2 text-sm text-deep-navy">
                    {activeEvent.bulletPoints.map((bp, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brown"
                        />
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activeEvent.videos.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
                    Event Video Highlights
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeEvent.videos.map((vidUrl, i) => (
                      <video
                        key={`${vidUrl}-${i}`}
                        src={vidUrl}
                        controls
                        playsInline
                        className="aspect-video w-full rounded-[10px] border border-sand bg-black"
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const target = activeEvent;
                    setActiveEvent(null);
                    setInquiryEvent(target);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-cream shadow-soft hover:bg-deep-navy"
                >
                  <span>Book / Enquire About This Event</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </button>

                {activeEvent.safeLink ? (
                  <button
                    type="button"
                    onClick={() =>
                      setTrackedLinkTarget({
                        url: activeEvent.safeLink!,
                        eventName: activeEvent.header,
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brown hover:underline"
                  >
                    <span>Visit External Booking Link</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Tracked Link Lead Capture Modal (captures email & consent before external redirect) */}
      <LinkLeadCaptureModal
        isOpen={Boolean(trackedLinkTarget)}
        destinationUrl={trackedLinkTarget?.url ?? null}
        eventName={trackedLinkTarget?.eventName ?? null}
        onClose={() => setTrackedLinkTarget(null)}
      />

      {/* Event Inquiry Form Modal (stores Form lead with prefilled Event Name) */}
      {inquiryEvent ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/75 p-4 backdrop-blur-[3px]"
          onClick={() => setInquiryEvent(null)}
        >
          <div
            ref={inquiryModalRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Enquire about ${inquiryEvent.header}`}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[16px] border border-sand bg-cream p-5 text-deep-navy shadow-elevated focus:outline-none sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-sand pb-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brown">
                  Event Booking Enquiry
                </p>
                <h3 className="mt-0.5 font-serif text-xl font-semibold text-deep-navy">
                  {inquiryEvent.header}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInquiryEvent(null)}
                aria-label="Close event inquiry form"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sand bg-beige/70 text-deep-navy hover:bg-beige"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <ContactEnquiryForm
              instrumentOptions={instrumentOptions}
              initialEventName={inquiryEvent.header}
              initialEventType="Live Acoustic Performance"
              source="event_inquiry"
              variant="embedded"
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
