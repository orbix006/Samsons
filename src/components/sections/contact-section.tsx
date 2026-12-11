import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { BackgroundImageSlider, Eyebrow, type BackgroundSlide } from "@/components/ui";
import { CallActionButton } from "@/components/ui/call-action-button";
import { SocialPlatformIcon } from "@/components/ui/social-platform-icon";
import { ContactEnquiryForm } from "@/components/forms/contact-enquiry-form";
import { siteConfig } from "@/lib/config/site";
import { DEFAULT_CLASS_OFFERINGS } from "@/lib/mock/academy-showcase";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicEvents,
  getPublicSiteSettings,
  getPublicSocialLinks,
} from "@/lib/supabase/queries";
import {
  buildTelHref,
  buildWhatsAppUrl,
  sanitizeHttpUrl,
} from "@/lib/utils/format";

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
  const [classes, events, settings, socialLinks] = await Promise.all([
    getActiveMusicClasses(),
    getPublicEvents(),
    getPublicSiteSettings(),
    getPublicSocialLinks(),
  ]);
  const activeClassNames =
    classes.length > 0
      ? classes.map((item) => item.name)
      : DEFAULT_CLASS_OFFERINGS.map((item) => item.name);
  const instrumentOptions = buildAllowedInstruments(activeClassNames);
  const eventOptions = events.map((ev) => ev.header);

  const phoneDisplay = settings.phone || siteConfig.contact.phone;
  const altPhoneDisplay = settings.altPhone || siteConfig.contact.altPhone;
  const whatsappDisplay =
    settings.whatsappNumber || siteConfig.contact.whatsappNumber;
  const emailDisplay = settings.email;
  const hoursDisplay = settings.operatingHours;
  const branches =
    settings.branches.length > 0
      ? settings.branches
      : [...siteConfig.contact.branches];

  const phoneHref = buildTelHref(phoneDisplay);
  const altPhoneHref = buildTelHref(altPhoneDisplay);
  const emailHref = emailDisplay ? `mailto:${emailDisplay}` : null;
  const whatsappHref = buildWhatsAppUrl(whatsappDisplay);
  const instagramHref = sanitizeHttpUrl(
    settings.instagramUrl || siteConfig.contact.instagramUrl,
  );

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
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Official Contact Channels, Pune Branches & Social Links */}
          <div className="lg:col-span-5 space-y-7">
            <div className="space-y-4">
              <Eyebrow>GET IN TOUCH</Eyebrow>

              <h2
                id="contact-heading"
                className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-deep-navy sm:text-5xl"
              >
                Let&apos;s Begin Your{" "}
                <span className="italic font-medium text-tan">
                  Musical Journey.
                </span>
              </h2>

              <p className="max-w-md text-base leading-relaxed text-muted sm:text-[1.0625rem]">
                Have a question about classes or want to explore the right
                instrument for you? Get in touch with us.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#contact-enquiry-form"
                  className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                >
                  <span>Book a Trial Class</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </a>

                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-navy/35 bg-transparent px-5 py-2.5 text-xs font-semibold tracking-wide text-deep-navy transition-colors hover:border-tan hover:bg-tan/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                  >
                    <MessageCircle
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-[#25D366]"
                    />
                    <span>Chat on WhatsApp</span>
                  </a>
                ) : null}
              </div>
            </div>

            <div
              id="contact-details"
              className="space-y-4 border-t border-sand/65 pt-7 scroll-mt-24"
            >
              {/* WhatsApp & Call Cards */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {whatsappHref ? (
                  <div className="flex flex-col justify-between rounded-[14px] border border-sand/85 bg-surface-elevated/85 p-4 shadow-soft">
                    <div className="space-y-1.5">
                      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                        <MessageCircle
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-[#25D366]"
                        />
                        <span>WHATSAPP</span>
                      </p>
                      <p className="text-sm font-semibold text-deep-navy">
                        {whatsappDisplay}
                      </p>
                    </div>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#25D366]/45 bg-[#25D366]/12 px-3.5 py-2 text-xs font-semibold text-[#1b8c45] transition-colors hover:bg-[#25D366] hover:text-white"
                    >
                      <span>Chat on WhatsApp</span>
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  </div>
                ) : null}

                {phoneHref || altPhoneHref ? (
                  <div className="flex flex-col justify-between rounded-[14px] border border-sand/85 bg-surface-elevated/85 p-4 shadow-soft">
                    <div className="space-y-1.5">
                      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                        <Phone aria-hidden="true" className="h-3.5 w-3.5 text-tan" />
                        <span>CALL US</span>
                      </p>
                      <div className="space-y-1">
                        {phoneHref ? (
                          <a
                            href={phoneHref}
                            className="block text-sm font-semibold text-deep-navy transition-colors hover:text-brown"
                          >
                            {phoneDisplay}
                          </a>
                        ) : null}
                        {altPhoneHref ? (
                          <a
                            href={altPhoneHref}
                            className="block text-sm font-semibold text-deep-navy transition-colors hover:text-brown"
                          >
                            {altPhoneDisplay}
                          </a>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-4">
                      <CallActionButton
                        primaryPhone={phoneDisplay}
                        secondaryPhone={altPhoneDisplay}
                        academyName={settings.academyName}
                        variant="pill"
                        label="Call Now"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Our Locations — Two Pune Branches */}
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                  OUR LOCATIONS
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {branches.map((branch) => {
                    const safeMap = sanitizeHttpUrl(branch.mapsUrl);
                    if (!safeMap) return null;
                    return (
                      <div
                        key={branch.id}
                        className="flex flex-col justify-between rounded-[14px] border border-sand/85 bg-surface-elevated/85 p-4 shadow-soft"
                      >
                        <div className="space-y-1">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brown">
                            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-tan shrink-0" />
                            <span>{branch.name}</span>
                          </p>
                          <p className="text-sm font-medium leading-snug text-deep-navy">
                            {branch.location}
                          </p>
                        </div>

                        <a
                          href={safeMap}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Get directions to ${branch.name} (${branch.location}) on Google Maps`}
                          className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-navy/30 bg-transparent px-3.5 py-2 text-xs font-semibold text-deep-navy transition-colors hover:border-tan hover:bg-tan/15"
                        >
                          <span>Get Directions</span>
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Follow Us — Official Instagram */}
              {instagramHref ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-sand/85 bg-surface-elevated/85 p-4 shadow-soft">
                  <div className="space-y-1">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                      <SocialPlatformIcon
                        platform="instagram"
                        className="h-3.5 w-3.5 text-tan"
                      />
                      <span>FOLLOW US</span>
                    </p>
                    <p className="text-sm font-medium text-deep-navy">
                      Instagram: {siteConfig.contact.instagramHandle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={instagramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-semibold text-cream shadow-soft transition-colors hover:bg-deep-navy"
                    >
                      <span>Visit Instagram</span>
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>

                    {socialLinks
                      .filter((s) => s.platform !== "instagram")
                      .map((social) => (
                        <a
                          key={social.id}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          title={social.label}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-cream text-tan transition-colors hover:border-tan hover:bg-tan hover:text-[#0C1629]"
                        >
                          <SocialPlatformIcon
                            platform={social.platform}
                            className="h-4 w-4"
                          />
                        </a>
                      ))}
                  </div>
                </div>
              ) : null}

              {/* Optional Verified Email & Operating Hours (only displayed if explicitly configured) */}
              {emailHref || hoursDisplay ? (
                <div className="flex flex-wrap gap-6 pt-1 text-sm text-deep-navy">
                  {emailHref ? (
                    <a
                      href={emailHref}
                      className="inline-flex items-center gap-2 font-medium text-deep-navy transition-colors hover:text-brown"
                    >
                      <Mail aria-hidden="true" className="h-4 w-4 text-tan" />
                      <span className="break-all">{emailDisplay}</span>
                    </a>
                  ) : null}
                  {hoursDisplay ? (
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Clock aria-hidden="true" className="h-4 w-4 text-tan" />
                      <span>{hoursDisplay}</span>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Column: Cream Contact Form Card */}
          <div id="contact-enquiry-form" className="lg:col-span-7 scroll-mt-28">
            <ContactEnquiryForm
              instrumentOptions={instrumentOptions}
              eventOptions={eventOptions}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
