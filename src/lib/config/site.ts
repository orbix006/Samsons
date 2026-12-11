/**
 * Global site configuration and navigation structure for the Music Academy.
 */
export type ThemeMode = "light" | "dark";
export const THEME_STORAGE_KEY = "samson_theme";

export interface NavItem {
  label: string;
  href: string;
  sectionId: string;
}

export interface StoryMilestone {
  id: string;
  /** Editable chapter or year label. */
  year: string;
  phase: string;
  title: string;
  description: string;
  image?: {
    src: string;
    alt: string;
    objectPosition?: string;
  };
}

export interface AcademyBranchLocation {
  id: string;
  name: string;
  location: string;
  mapsUrl: string;
  /** True when the URL is a branch search query awaiting manual share-link verification. */
  isSearchFallback?: boolean;
}

function resolveSiteUrl(rawUrl: string | undefined): string {
  const candidate = rawUrl?.trim();
  if (!candidate) {
    return "http://localhost:3000";
  }

  try {
    const parsed = new URL(candidate);
    return parsed.origin;
  } catch {
    return "http://localhost:3000";
  }
}

export const siteConfig = {
  name: "Samson's Music Academy",
  shortName: "Samson's",
  description:
    "Samson's Music Academy is a space built around the belief that music is for everyone — nurturing creativity, personal guidance, and expression in studio and online.",
  url: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  copyrightYear: 2026,
  logo: {
    primary: {
      src: "/images/logo/samsons-logo-primary.png",
      svgSrc: "/images/logo/samsons-logo-primary.svg",
      width: 2142,
      height: 533,
      alt: "Samsons — Simplified Music Education",
    },
    light: {
      src: "/images/logo/samsons-logo-light.png",
      svgSrc: "/images/logo/samsons-logo-light.svg",
      width: 2142,
      height: 533,
      alt: "Samsons — Simplified Music Education",
    },
    dark: {
      src: "/images/logo/samsons-logo-dark.png",
      svgSrc: "/images/logo/samsons-logo-dark.svg",
      width: 2142,
      height: 533,
      alt: "Samsons — Simplified Music Education",
    },
    compact: {
      src: "/images/logo/samsons-logo-compact.png",
      svgSrc: "/images/logo/samsons-logo-compact.svg",
      width: 2129,
      height: 405,
      alt: "Samson's Music Academy",
    },
    compactLight: {
      src: "/images/logo/samsons-logo-compact-light.png",
      svgSrc: "/images/logo/samsons-logo-compact-light.svg",
      width: 2129,
      height: 405,
      alt: "Samson's Music Academy",
    },
    icon: {
      src: "/images/logo/samsons-logo-icon.png",
      svgSrc: "/images/logo/samsons-logo-icon.svg",
      width: 512,
      height: 512,
      alt: "Samsons musical emblem",
    },
  } as const,
  routes: {
    home: "/",
    auth: "/auth",
    forbidden: "/403",
    classesShowcase: "/classes",
    events: "/events",
    admin: "/admin",
    adminClasses: "/admin/classes",
    adminTestimonials: "/admin/testimonials",
    adminLeads: "/admin/leads",
    adminClassManagement: "/admin/class-management",
    adminContent: "/admin/content",
    adminContact: "/admin/contact",
    adminSocial: "/admin/social",
    adminSettings: "/admin/settings",
    adminStudio: "/admin/studio",
    terms: "/terms",
    privacy: "/privacy",
  },
  navItems: [
    { label: "Home", href: "/#home", sectionId: "home" },
    { label: "About Us", href: "/#about", sectionId: "about" },
    { label: "Our Story", href: "/#our-story", sectionId: "our-story" },
    { label: "Classes", href: "/#classes", sectionId: "classes" },
    { label: "Events", href: "/#studio", sectionId: "studio" },
    {
      label: "Our Purpose",
      href: "/#mission-vision",
      sectionId: "mission-vision",
    },
    {
      label: "Testimonials",
      href: "/#testimonials",
      sectionId: "testimonials",
    },
    { label: "Contact Us", href: "/#contact", sectionId: "contact" },
  ] satisfies readonly NavItem[],
  footerExploreLinks: [
    { label: "Home", href: "/#home", sectionId: "home" },
    { label: "About Us", href: "/#about", sectionId: "about" },
    { label: "Our Story", href: "/#our-story", sectionId: "our-story" },
    { label: "Classes", href: "/#classes", sectionId: "classes" },
    { label: "Events", href: "/#studio", sectionId: "studio" },
    {
      label: "Our Purpose",
      href: "/#mission-vision",
      sectionId: "mission-vision",
    },
    {
      label: "Testimonials",
      href: "/#testimonials",
      sectionId: "testimonials",
    },
    { label: "Contact Us", href: "/#contact", sectionId: "contact" },
  ] satisfies readonly NavItem[],
  /**
   * Authoritative public contact details for Samson's Music Academy.
   * Empty strings for unverified optional fields prevent invented values.
   */
  contact: {
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "+91 97661 69639",
    altPhone:
      process.env.NEXT_PUBLIC_CONTACT_ALT_PHONE?.trim() || "+91 93566 30452",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
    address:
      process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() ||
      "Viman Nagar & Dhanori, Pune, Maharashtra",
    whatsappNumber:
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || "+91 98228 26548",
    whatsappGreeting: "",
    instagramUrl:
      process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() ||
      "https://www.instagram.com/samsonsmusicacademy/",
    instagramHandle: "@samsonsmusicacademy",
    mapsUrl:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL?.trim() ||
      "https://www.google.com/maps/search/?api=1&query=Samson%27s+Music+Academy%2C+Viman+Nagar%2C+Pune%2C+Maharashtra",
    branches: [
      {
        id: "viman-nagar",
        name: "Viman Nagar Branch",
        location: "Viman Nagar, Pune, Maharashtra",
        mapsUrl:
          process.env.NEXT_PUBLIC_VIMAN_NAGAR_MAPS_URL?.trim() ||
          "https://www.google.com/maps/search/?api=1&query=Samson%27s+Music+Academy%2C+Viman+Nagar%2C+Pune%2C+Maharashtra",
        isSearchFallback: !process.env.NEXT_PUBLIC_VIMAN_NAGAR_MAPS_URL?.trim(),
      },
      {
        id: "dhanori",
        name: "Dhanori Branch",
        location: "Dhanori, Pune, Maharashtra",
        mapsUrl:
          process.env.NEXT_PUBLIC_DHANORI_MAPS_URL?.trim() ||
          "https://www.google.com/maps/search/?api=1&query=Samson%27s+Music+Academy%2C+Dhanori%2C+Pune%2C+Maharashtra",
        isSearchFallback: !process.env.NEXT_PUBLIC_DHANORI_MAPS_URL?.trim(),
      },
    ] satisfies readonly AcademyBranchLocation[],
  },
  /**
   * Thematic storytelling chapters introducing how learners grow at Samson's Music Academy.
   */
  storyTimeline: [
    {
      id: "chapter-01",
      year: "Chapter 01",
      phase: "Theme 01 · Beginnings",
      title: "The Beginning",
      description:
        "Every musical path starts with curiosity — taking that welcoming first step toward an instrument in an environment free from pressure.",
      image: {
        src: "/images/academy/story-studio.webp",
        alt: "Samson's Music Academy studio lined with guitars, keyboard, and drums",
        objectPosition: "50% 50%",
      },
    },
    {
      id: "chapter-02",
      year: "Chapter 02",
      phase: "Theme 02 · Craft & Understanding",
      title: "Building the Foundation",
      description:
        "Through patient guidance, listening, and essential technique, students turn unfamiliar notes into steady, confident musical fluency.",
      image: {
        src: "/images/academy/story-mentorship-review.webp",
        alt: "Academy mentors carefully reviewing student assessments at the showcase table",
        objectPosition: "50% 50%",
      },
    },
    {
      id: "chapter-03",
      year: "Chapter 03",
      phase: "Theme 03 · Shared Growth",
      title: "Growing Together",
      description:
        "Guided mentorship and mutual encouragement help learners stay inspired, overcome challenges, and appreciate the rhythm of consistent progress.",
      image: {
        src: "/images/academy/story-growing-together.webp",
        alt: "Samson's Music Academy instructors and students gathered together in the studio",
        objectPosition: "50% 50%",
      },
    },
    {
      id: "chapter-04",
      year: "Chapter 04",
      phase: "Theme 04 · Expression",
      title: "Beyond the Classroom",
      description:
        "Music deepens when it is shared — giving students spaces to express creativity, collaborate, and gain poise through performance.",
      image: {
        src: "/images/academy/story-performance.webp",
        alt: "Students collaborating on acoustic guitars and vocals inside the academy room",
        objectPosition: "50% 50%",
      },
    },
    {
      id: "chapter-05",
      year: "Chapter 05",
      phase: "Theme 05 · Lifelong Music",
      title: "The Journey Continues",
      description:
        "Music grows alongside every stage of life, becoming a lasting language for creativity, confidence, and personal expression.",
      image: {
        src: "/images/academy/story-community.webp",
        alt: "Students, mentors, and young musicians smiling together at Samson's Music Academy",
        objectPosition: "50% 50%",
      },
    },
  ] satisfies readonly StoryMilestone[],
} as const;

export type SiteConfig = typeof siteConfig;
