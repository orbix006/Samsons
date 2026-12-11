import type { Metadata } from "next";
import { LegalPageShell } from "@/components/layout/legal-page-shell";
import { siteConfig } from "@/lib/config/site";
import { getPublicSiteSettings } from "@/lib/supabase/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const title = `Privacy Policy | ${settings.academyName}`;
  const description = `How ${settings.academyName} collects, uses, and shares enquiry details with its lead management system (Lunar Pay).`;

  return {
    title,
    description,
    alternates: {
      canonical: "/privacy",
    },
    openGraph: {
      type: "website",
      url: "/privacy",
      siteName: settings.academyName,
      title,
      description,
      images: ["/images/hero/hero-piano.jpg"],
    },
  };
}

export default async function PrivacyPage() {
  const settings = await getPublicSiteSettings();
  const academyName = settings.academyName;
  const phoneDisplay = settings.phone;
  const emailDisplay = settings.email;
  const addressDisplay = settings.address;

  return (
    <LegalPageShell
      eyebrow="LEGAL"
      title="Privacy Policy"
      subtitle={`How ${academyName} handles visitor enquiry details, lead-system sharing with Lunar Pay, and related third-party services.`}
      lastUpdatedLabel="[Insert Effective Date, e.g., Month Day, Year]"
      siblingLink={{
        label: "Terms of Service",
        href: siteConfig.routes.terms,
      }}
    >
      <section aria-labelledby="privacy-collected" className="space-y-3">
        <h2
          id="privacy-collected"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          1. Information Collected Through the Enquiry Form
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          When you submit an enquiry through our homepage contact section or
          enquiry popup, we collect the details you enter into the form:
        </p>
        <ul className="list-disc space-y-1.5 pl-6 text-base leading-relaxed text-dark-brown/90">
          <li>
            <strong className="font-semibold text-deep-navy">Name</strong>
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Phone</strong>{" "}
            number
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Email</strong>{" "}
            address
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Instrument you want to learn
            </strong>
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Preferred learning mode
            </strong>{" "}
            (Offline / Online)
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Location</strong>{" "}
            (city or area)
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Additional message
            </strong>{" "}
            (optional notes about your experience or timings)
          </li>
        </ul>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Our backend also records which enquiry source submitted the request
          (website contact section or enquiry popup) so enquiries can be tracked
          and responded to appropriately.
        </p>
      </section>

      <section aria-labelledby="privacy-purpose" className="space-y-3">
        <h2
          id="privacy-purpose"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          2. Why This Information Is Collected &amp; How It Is Used
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          We collect these details solely to respond to prospective student or
          parent enquiries. Specifically, the academy uses your submission to:
        </p>
        <ul className="list-disc space-y-1.5 pl-6 text-base leading-relaxed text-dark-brown/90">
          <li>
            Call or email you back regarding classes for your selected
            instrument.
          </li>
          <li>
            Match your inquiry to suitable faculty schedules and your preferred
            learning mode (Offline in-studio or Online).
          </li>
          <li>
            Coordinate nearby studio scheduling or time-zone convenience based on
            your indicated location.
          </li>
          <li>
            Prevent spam, duplicate submissions, and automated abuse of the
            enquiry form.
          </li>
        </ul>
      </section>

      <section aria-labelledby="privacy-lead-system" className="space-y-3">
        <h2
          id="privacy-lead-system"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          3. Lead Storage &amp; Sharing with Lunar Pay
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Enquiry submissions are processed and stored in the academy&rsquo;s
          lead database and queued for synchronization with the academy&rsquo;s
          lead-management system,{" "}
          <strong className="font-semibold text-deep-navy">Lunar Pay</strong>.
        </p>
        <p className="text-base leading-relaxed text-dark-brown/90">
          By submitting an enquiry form, your enquiry details (name, phone,
          email, selected instrument, preferred mode, location, and submission
          source) are collected by {academyName} and shared with{" "}
          <strong className="font-semibold text-deep-navy">Lunar Pay</strong> so
          the academy can manage prospective student follow-ups and lead
          records.
        </p>
        <p className="text-sm leading-relaxed text-brown">
          <span className="italic">
            [Insert Academy Data Retention Schedule — specify how long enquiry
            records are kept if no enrolment occurs, and any Lunar Pay account /
            business specifics once finalized.]
          </span>
        </p>
      </section>

      <section aria-labelledby="privacy-protection" className="space-y-3">
        <h2
          id="privacy-protection"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          4. Access and Protection of Submitted Information
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Enquiry submissions are transmitted directly to the academy&rsquo;s
          server endpoint rather than written from the public browser without
          validation. Access to stored lead data is intended for authorized
          academy personnel and administrative workflows involved in responding
          to enquiries.
        </p>
        <p className="text-base leading-relaxed text-dark-brown/90">
          If you would like to request access to, correction of, or deletion of
          enquiry information you submitted, please contact us using the details
          in Section 6 below.
        </p>
      </section>

      <section aria-labelledby="privacy-third-party" className="space-y-3">
        <h2
          id="privacy-third-party"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          5. Third-Party Services Used by the Website
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Where configured for website operation, the site integrates with
          external service providers to perform specific technical functions:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base leading-relaxed text-dark-brown/90">
          <li>
            <strong className="font-semibold text-deep-navy">Supabase:</strong>{" "}
            Authentication, active class/studio data, and lead database storage.
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Lunar Pay:</strong>{" "}
            Academy lead-management system receiving shared enquiry records.
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Cloudflare Turnstile:
            </strong>{" "}
            Automated spam and bot verification during form submission.
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Upstash Redis:
            </strong>{" "}
            Temporary IP-based rate-limit counting to prevent excessive repeat
            submissions.
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Resend:</strong>{" "}
            Delivering new-enquiry email notifications to the academy owner.
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              External Communication &amp; Map Links:
            </strong>{" "}
            If you choose to click links to WhatsApp, Instagram, Google Maps, or
            external studio items, those services operate under their own
            privacy policies.
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-brown">
          The website also uses browser storage (<code className="text-xs">sessionStorage</code>{" "}
          and <code className="text-xs">localStorage</code>) on your device to
          remember if you dismissed or submitted the enquiry popup so it is not
          shown repeatedly, as well as a first-party <code className="text-xs">samson_vt</code>{" "}
          tracking cookie and an irreversible cryptographic digest of your
          network address (retained for up to 90 days) so unique visits can be
          counted without storing or displaying raw IP addresses.
        </p>
      </section>

      <section aria-labelledby="privacy-contact" className="space-y-3">
        <h2
          id="privacy-contact"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          6. Contact Details for Privacy Questions
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          If you have questions about this Privacy Policy or wish to request
          updates or removal of your enquiry details, please reach out to:
        </p>
        <ul className="space-y-2 rounded-[12px] border border-sand bg-surface-elevated p-5 text-sm text-dark-brown">
          <li>
            <strong className="font-semibold text-deep-navy">Academy:</strong>{" "}
            {academyName}
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Legal Entity:
            </strong>{" "}
            <span className="italic text-brown">
              [Insert Registered Business / Legal Entity Name]
            </span>
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Address:</strong>{" "}
            {addressDisplay || (
              <span className="italic text-brown">
                [Insert Studio / Academy Physical Address]
              </span>
            )}
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">
              Privacy Email:
            </strong>{" "}
            {emailDisplay || (
              <span className="italic text-brown">
                [Insert Privacy / Contact Email — Pending Configuration]
              </span>
            )}
          </li>
          <li>
            <strong className="font-semibold text-deep-navy">Phone:</strong>{" "}
            {phoneDisplay || (
              <span className="italic text-brown">
                [Insert Official Contact Phone — Pending Configuration]
              </span>
            )}
          </li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
