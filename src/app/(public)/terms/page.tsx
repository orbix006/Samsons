import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/layout/legal-page-shell";
import { siteConfig } from "@/lib/config/site";
import { getPublicSiteSettings } from "@/lib/supabase/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const title = `Terms of Service | ${settings.academyName}`;
  const description = `Website usage guidelines, music class enquiry terms, and service terms for ${settings.academyName}.`;

  return {
    title,
    description,
    alternates: {
      canonical: "/terms",
    },
    openGraph: {
      type: "website",
      url: "/terms",
      siteName: settings.academyName,
      title,
      description,
      images: ["/images/hero/hero-piano.jpg"],
    },
  };
}

export default async function TermsPage() {
  const settings = await getPublicSiteSettings();
  const academyName = settings.academyName;
  const phoneDisplay = settings.phone;
  const emailDisplay = settings.email;
  const addressDisplay = settings.address;

  return (
    <LegalPageShell
      eyebrow="LEGAL"
      title="Terms of Service"
      subtitle={`These Terms of Service outline general guidelines for visiting and submitting enquiries on the ${academyName} website.`}
      lastUpdatedLabel="[Insert Effective Date, e.g., Month Day, Year]"
      siblingLink={{
        label: "Privacy Policy",
        href: siteConfig.routes.privacy,
      }}
    >
      <section aria-labelledby="terms-usage" className="space-y-3">
        <h2
          id="terms-usage"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          1. General Website Usage
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          This website is operated under the name{" "}
          <strong className="font-semibold text-deep-navy">
            {academyName}
          </strong>{" "}
          (<span className="italic text-brown">[Registered Legal Entity Name, if applicable]</span>).
          By accessing or browsing this website, you agree to use it only for
          lawful, personal, and informational purposes related to learning about
          the academy and submitting genuine enquiries.
        </p>
        <p className="text-base leading-relaxed text-dark-brown/90">
          You must not attempt to interfere with website availability, bypass
          spam or security controls, submit automated bulk requests, or access
          restricted administrative areas without authorization.
        </p>
      </section>

      <section aria-labelledby="terms-classes" className="space-y-3">
        <h2
          id="terms-classes"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          2. Music Classes and Learning Services
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Information displayed on this website—including instrument offerings,
          studio or online learning formats, schedules, and studio features—is
          provided for general guidance and may be updated as faculty availability
          or curriculum offerings evolve.
        </p>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Viewing classes or submitting an enquiry on the website does not
          guarantee seat availability or establish enrolment. Enrolment, fee
          schedules, attendance policies, and trial session terms are confirmed
          directly by{" "}
          <span className="italic text-brown">
            {siteConfig.name} / [Insert Enrolment &amp; Fee Policy Summary or Reference]
          </span>
          .
        </p>
      </section>

      <section aria-labelledby="terms-enquiries" className="space-y-3">
        <h2
          id="terms-enquiries"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          3. Enquiry Submission and Communication
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          When you submit details through the homepage contact section or
          enquiry popup, you request that our academy team contact you regarding
          music classes or studio sessions using the phone number or email address
          you provided.
        </p>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Handling of personal details submitted through enquiry forms is
          described in our{" "}
          <Link
            href={siteConfig.routes.privacy}
            className="font-medium text-navy underline decoration-sand underline-offset-4 hover:text-brown hover:decoration-tan"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="terms-accuracy" className="space-y-3">
        <h2
          id="terms-accuracy"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          4. Accuracy of Information Submitted by Visitors
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          Visitors submitting an enquiry or creating an account confirm that the
          contact details and information provided are accurate, belong to them
          (or a student on whose behalf they are authorized to enquire), and are
          not misleading or impersonating another person.
        </p>
      </section>

      <section aria-labelledby="terms-ip" className="space-y-3">
        <h2
          id="terms-ip"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          5. Website Content and Intellectual Property
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          All text, layout designs, branding, logos, photographs, and course
          descriptions published on this website remain the property of{" "}
          {academyName}{" "}
          <span className="italic text-brown">
            / [Insert Licensor or Copyright Holder Name if different]
          </span>{" "}
          unless otherwise credited. Content may not be copied, reproduced, or
          republished for commercial purposes without prior written permission.
        </p>
      </section>

      <section aria-labelledby="terms-external" className="space-y-3">
        <h2
          id="terms-external"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          6. External Links
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          This website may include links to external platforms or resources (such
          as studio event links, WhatsApp, Instagram, or Google Maps). These
          third-party websites are operated independently and governed by their
          own terms and privacy policies. {academyName} is not responsible
          for the content or practices of external sites.
        </p>
      </section>

      <section aria-labelledby="terms-liability" className="space-y-3">
        <h2
          id="terms-liability"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          7. Limitation of Liability
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          This website and its informational content are provided on an
          &ldquo;as available&rdquo; basis. While care is taken to keep class
          and academy information current, {academyName} makes no warranty
          that the site will always remain uninterrupted or free of errors, and
          to the extent permitted by applicable law,{" "}
          <span className="italic text-brown">
            [specify applicable jurisdiction, e.g., courts in City, State]
          </span>
          , shall not be liable for indirect or incidental damages arising from
          the use of, or inability to access, this website.
        </p>
      </section>

      <section aria-labelledby="terms-updates" className="space-y-3">
        <h2
          id="terms-updates"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          8. Updates to These Terms
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          These Terms of Service may be revised periodically to reflect website
          changes, operational updates, or applicable legal requirements. Any
          updated version will be posted on this page with a revised
          &ldquo;Last updated&rdquo; date.
        </p>
      </section>

      <section aria-labelledby="terms-contact" className="space-y-3">
        <h2
          id="terms-contact"
          className="font-serif text-2xl font-semibold text-deep-navy sm:text-[1.75rem]"
        >
          9. Contact Information
        </h2>
        <p className="text-base leading-relaxed text-dark-brown/90">
          For questions regarding these Terms of Service, please contact{" "}
          {academyName}:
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
            <strong className="font-semibold text-deep-navy">Email:</strong>{" "}
            {emailDisplay || (
              <span className="italic text-brown">
                [Insert Official Contact Email — Pending Configuration]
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
