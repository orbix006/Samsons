import { Mail, Phone } from "lucide-react";
import { BackgroundImageSlider, Eyebrow, type BackgroundSlide } from "@/components/ui";
import { ContactEnquiryForm } from "@/components/forms/contact-enquiry-form";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicSiteSettings,
} from "@/lib/supabase/queries";
import { buildTelHref } from "@/lib/utils/format";

const CONTACT_BACKGROUND_SLIDES: readonly BackgroundSlide[] = [
  {
    src: "/images/studio/studio-recording-suite.webp",
    alt: "Warm walnut acoustic recording and mixing suite",
  },
  {
    src: "/images/studio/studio-ensemble-room.webp",
    alt: "Ensemble rehearsal suite bathed in subtle cove lighting",
  },
  {
    src: "/images/classes/class-vocals.webp",
    alt: "Studio condenser microphone prepared for vocal coaching",
  },
  {
    src: "/images/classes/class-guitar.webp",
    alt: "Fingerstyle acoustic guitar beside notation stand",
  },
] as const;

export async function ContactSection() {
  const [classes, settings] = await Promise.all([
    getActiveMusicClasses(),
    getPublicSiteSettings(),
  ]);
  const instrumentOptions = buildAllowedInstruments(
    classes.map((item) => item.name),
  );

  const phoneDisplay = settings.phone;
  const emailDisplay = settings.email;
  const phoneHref = buildTelHref(phoneDisplay);
  const emailHref = emailDisplay ? `mailto:${emailDisplay}` : null;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative scroll-mt-24 overflow-hidden border-t border-sand/60 academy-surface-navy py-20 text-deep-navy sm:py-28 lg:py-32"
    >
      <BackgroundImageSlider
        slides={CONTACT_BACKGROUND_SLIDES}
        tone="dark"
        intervalMs={7600}
        imageOpacityClassName="opacity-25"
        overlayClassName="bg-[var(--theme-section-band-bg)]/85"
      />

      <div className="container-academy relative z-10">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Heading, Intro, Phone & Email */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <Eyebrow>GET IN TOUCH</Eyebrow>

              <h2
                id="contact-heading"
                className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-deep-navy sm:text-5xl"
              >
                Begin Your Musical{" "}
                <span className="italic font-medium text-tan">Journey</span>
              </h2>

              <p className="max-w-md text-base leading-relaxed text-muted sm:text-[1.0625rem]">
                Share your preferred instrument, learning style, and city—our
                faculty team will help arrange your studio or online trial
                session.
              </p>
            </div>

            <div className="space-y-4 border-t border-sand/65 pt-8">
              {phoneHref ? (
                <a
                  href={phoneHref}
                  className="group flex items-center gap-4 text-sm text-deep-navy transition-colors hover:text-brown"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-surface-elevated text-tan transition-colors group-hover:border-tan">
                    <Phone aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-brown">
                      Phone
                    </span>
                    <span className="mt-0.5 block font-medium text-deep-navy">
                      {phoneDisplay}
                    </span>
                  </span>
                </a>
              ) : (
                <div className="flex items-center gap-4 text-sm text-muted">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-surface-elevated/80 text-tan">
                    <Phone aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-brown">
                      Phone
                    </span>
                    <span className="mt-0.5 block text-muted">
                      Phone number pending configuration
                    </span>
                  </span>
                </div>
              )}

              {emailHref ? (
                <a
                  href={emailHref}
                  className="group flex items-center gap-4 text-sm text-deep-navy transition-colors hover:text-brown"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-surface-elevated text-tan transition-colors group-hover:border-tan">
                    <Mail aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-brown">
                      Email
                    </span>
                    <span className="mt-0.5 block font-medium text-deep-navy">
                      {emailDisplay}
                    </span>
                  </span>
                </a>
              ) : (
                <div className="flex items-center gap-4 text-sm text-muted">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-surface-elevated/80 text-tan">
                    <Mail aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-brown">
                      Email
                    </span>
                    <span className="mt-0.5 block text-muted">
                      Email address pending configuration
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Cream Contact Form Card */}
          <div className="lg:col-span-7">
            <ContactEnquiryForm instrumentOptions={instrumentOptions} />
          </div>
        </div>
      </div>
    </section>
  );
}
