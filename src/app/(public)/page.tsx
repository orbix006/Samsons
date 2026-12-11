import { Suspense } from "react";
import type { Metadata } from "next";
import { AboutSection } from "@/components/sections/about-section";
import { ClassesSection } from "@/components/sections/classes-section";
import { ContactSection } from "@/components/sections/contact-section";
import { CorePhilosophySection } from "@/components/sections/core-philosophy-section";
import { GallerySection } from "@/components/sections/gallery-section";
import { HeroSection } from "@/components/sections/hero-section";
import { MissionVisionSection } from "@/components/sections/mission-vision-section";
import { StudioSection } from "@/components/sections/studio-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { WhyChooseUsSection } from "@/components/sections/why-choose-us-section";
import { siteConfig } from "@/lib/config/site";
import {
  getPublicCmsBundle,
  getPublicSiteSettings,
  getPublicSocialLinks,
  type PublicSiteSettingsRecord,
  type PublicSocialLinkRecord,
} from "@/lib/supabase/queries";
import { sanitizeHttpUrl } from "@/lib/utils/format";

const HOME_TAGLINE = "Where Music Becomes Your Language";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const title = `${settings.academyName} | ${HOME_TAGLINE}`;
  const description = settings.siteDescription || siteConfig.description;

  return {
    title,
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      url: "/",
      siteName: settings.academyName,
      title,
      description,
      images: [
        {
          url: "/images/hero/hero-piano.jpg",
          width: 1200,
          height: 630,
          alt: `${settings.academyName} — Conservatory & Private Studio`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/hero/hero-piano.jpg"],
    },
  };
}

function buildAcademyJsonLd(
  settings: PublicSiteSettingsRecord,
  socialLinks: readonly PublicSocialLinkRecord[],
): string {
  const safeMapsUrl = sanitizeHttpUrl(settings.mapsUrl);
  const safeInstagramUrl = sanitizeHttpUrl(settings.instagramUrl);
  const sameAs = Array.from(
    new Set([
      ...socialLinks.map((item) => item.url),
      ...(safeInstagramUrl ? [safeInstagramUrl] : []),
    ]),
  );
  const telephones = [settings.phone, settings.altPhone]
    .map((n) => n.trim())
    .filter(Boolean);

  const branchLocations = settings.branches.map((branch) => ({
    "@type": "Place",
    name: `${settings.academyName} — ${branch.name}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: branch.location,
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    ...(sanitizeHttpUrl(branch.mapsUrl)
      ? { hasMap: sanitizeHttpUrl(branch.mapsUrl) }
      : {}),
  }));

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "MusicSchool"],
    name: settings.academyName,
    description: settings.siteDescription || siteConfig.description,
    url: siteConfig.url,
    image: `${siteConfig.url}/images/hero/hero-piano.jpg`,
  };

  if (telephones.length === 1) {
    schema.telephone = telephones[0];
  } else if (telephones.length > 1) {
    schema.telephone = telephones;
  }

  if (settings.email) {
    schema.email = settings.email;
  }

  if (branchLocations.length > 0) {
    schema.location = branchLocations;
  } else if (settings.address) {
    schema.address = {
      "@type": "PostalAddress",
      streetAddress: settings.address,
    };
  }

  if (safeMapsUrl) {
    schema.hasMap = safeMapsUrl;
  }

  if (sameAs.length > 0) {
    schema.sameAs = sameAs;
  }

  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

function SectionLoadingSkeleton({
  surface = "cream",
}: {
  surface?: "cream" | "beige";
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading section content"
      className={
        surface === "beige"
          ? "border-t border-sand/60 academy-surface-beige py-20 sm:py-28"
          : "border-t border-sand/60 academy-surface-cream py-20 sm:py-28"
      }
    >
      <div className="container-academy space-y-10 animate-pulse">
        <div className="space-y-3">
          <div className="h-3 w-32 rounded bg-sand/75" />
          <div className="h-9 w-72 max-w-full rounded bg-sand/85" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-64 rounded-[14px] border border-sand bg-surface-elevated/80"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function PublicHomePage() {
  const [cms, settings, socialLinks] = await Promise.all([
    getPublicCmsBundle(),
    getPublicSiteSettings(),
    getPublicSocialLinks(),
  ]);
  const academyJsonLd = buildAcademyJsonLd(settings, socialLinks);

  return (
    <main className="flex-1 overflow-x-hidden bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: academyJsonLd }}
      />
      {/* #home */}
      <HeroSection content={cms.homepage} />

      {/* #about (About Us and Our Story timeline) */}
      <AboutSection
        aboutContent={cms.about}
        storyContent={cms.story}
        academyName={settings.academyName}
      />

      {/* #classes (Music Classes connected to Supabase) */}
      <Suspense fallback={<SectionLoadingSkeleton surface="beige" />}>
        <ClassesSection cms={cms.classesStudio} />
      </Suspense>

      {/* #studio (Events connected to Supabase) */}
      <Suspense fallback={<SectionLoadingSkeleton surface="cream" />}>
        <StudioSection cms={cms.classesStudio} />
      </Suspense>

      {/* #gallery (Published Performances & Videos connected to Supabase) */}
      <Suspense fallback={<SectionLoadingSkeleton surface="beige" />}>
        <GallerySection />
      </Suspense>

      {/* #why-choose-us */}
      <WhyChooseUsSection />

      {/* #mission-vision */}
      <MissionVisionSection />

      {/* #core-philosophy */}
      <CorePhilosophySection />

      {/* #testimonials */}
      <Suspense fallback={<SectionLoadingSkeleton surface="beige" />}>
        <TestimonialsSection />
      </Suspense>

      {/* #contact */}
      <Suspense fallback={<SectionLoadingSkeleton surface="cream" />}>
        <ContactSection />
      </Suspense>
    </main>
  );
}
