import type { Metadata } from "next";
import { AboutSection } from "@/components/sections/about-section";
import { ClassesSection } from "@/components/sections/classes-section";
import { ContactSection } from "@/components/sections/contact-section";
import { CorePhilosophySection } from "@/components/sections/core-philosophy-section";
import { HeroSection } from "@/components/sections/hero-section";
import { MissionVisionSection } from "@/components/sections/mission-vision-section";
import { StudioSection } from "@/components/sections/studio-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { WhyChooseUsSection } from "@/components/sections/why-choose-us-section";
import { siteConfig } from "@/lib/config/site";
import { sanitizeHttpUrl } from "@/lib/utils/format";

const HOME_TITLE = `${siteConfig.name} | Classical & Contemporary Music Classes`;
const HOME_DESCRIPTION =
  "Learn piano, guitar, drums, vocals, and ensemble music with experienced mentors in our studio or live online at Samson Music Academy.";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: siteConfig.name,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [
      {
        url: "/images/hero/hero-piano.jpg",
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — Conservatory & Private Studio`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ["/images/hero/hero-piano.jpg"],
  },
};

/**
 * Builds valid Schema.org JSON-LD for LocalBusiness & MusicSchool using only
 * verified values from `siteConfig`.
 *
 * TODO (Configuration): Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_ADDRESS`,
 * and `NEXT_PUBLIC_CONTACT_PHONE` in `.env.local` so structured data includes the
 * academy's live domain, street address, and telephone number.
 */
function buildAcademyJsonLd(): string {
  const safeMapsUrl = sanitizeHttpUrl(siteConfig.contact.mapsUrl);
  const safeInstagramUrl = sanitizeHttpUrl(siteConfig.contact.instagramUrl);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "MusicSchool"],
    name: siteConfig.name,
    description: HOME_DESCRIPTION,
    url: siteConfig.url,
    image: `${siteConfig.url}/images/hero/hero-piano.jpg`,
  };

  if (siteConfig.contact.phone) {
    schema.telephone = siteConfig.contact.phone;
  }

  if (siteConfig.contact.email) {
    schema.email = siteConfig.contact.email;
  }

  if (siteConfig.contact.address) {
    schema.address = {
      "@type": "PostalAddress",
      streetAddress: siteConfig.contact.address,
    };
  }

  if (safeMapsUrl) {
    schema.hasMap = safeMapsUrl;
  }

  if (safeInstagramUrl) {
    schema.sameAs = [safeInstagramUrl];
  }

  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export default function PublicHomePage() {
  const academyJsonLd = buildAcademyJsonLd();

  return (
    <main className="flex-1 overflow-x-hidden bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: academyJsonLd }}
      />
      {/* #home */}
      <HeroSection />

      {/* #about (About Us and Our Story timeline) */}
      <AboutSection />

      {/* #classes (Music Classes connected to Supabase) */}
      <ClassesSection />

      {/* #studio (Studio items connected to Supabase) */}
      <StudioSection />

      {/* #why-choose-us */}
      <WhyChooseUsSection />

      {/* #mission-vision */}
      <MissionVisionSection />

      {/* #core-philosophy */}
      <CorePhilosophySection />

      {/* #testimonials */}
      <TestimonialsSection />

      {/* #contact */}
      <ContactSection />
    </main>
  );
}
