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
  /** Editable date or year label (replace placeholder before publishing). */
  year: string;
  phase: string;
  title: string;
  description: string;
  image?: {
    src: string;
    alt: string;
  };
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
  name: "Samson Music Academy",
  shortName: "Samson",
  description:
    "Personalized classical and contemporary music education in studio and online.",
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
      alt: "Samsons Music Academy",
    },
    compactLight: {
      src: "/images/logo/samsons-logo-compact-light.png",
      svgSrc: "/images/logo/samsons-logo-compact-light.svg",
      width: 2129,
      height: 405,
      alt: "Samsons Music Academy",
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
    admin: "/admin",
    adminClasses: "/admin/classes",
    adminTestimonials: "/admin/testimonials",
    adminLeads: "/admin/leads",
    adminContent: "/admin/content",
    adminContact: "/admin/contact",
    adminSettings: "/admin/settings",
    adminStudio: "/admin/studio",
    terms: "/terms",
    privacy: "/privacy",
  },
  navItems: [
    { label: "Home", href: "/#home", sectionId: "home" },
    { label: "About Us", href: "/#about", sectionId: "about" },
    { label: "Music Classes", href: "/#classes", sectionId: "classes" },
    { label: "Events", href: "/#studio", sectionId: "studio" },
    { label: "Contact Us", href: "/#contact", sectionId: "contact" },
  ] satisfies readonly NavItem[],
  footerExploreLinks: [
    { label: "About Us", href: "/#about", sectionId: "about" },
    { label: "Our Story", href: "/#our-story", sectionId: "our-story" },
    { label: "Music Classes", href: "/#classes", sectionId: "classes" },
    { label: "Studio", href: "/#studio", sectionId: "studio" },
  ] satisfies readonly NavItem[],
  /**
   * TODO (Configuration): Provide the academy's real public contact details,
   * physical address (used in LegalBusiness/MusicSchool JSON-LD), WhatsApp number
   * (with country code, e.g. 919876543210), Instagram URL, and Google Maps URL
   * via `.env.local` (`NEXT_PUBLIC_*`) or directly below.
   * Empty strings prevent placeholder `#` links or fabricated JSON-LD values.
   */
  contact: {
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ?? "",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() ?? "",
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ?? "",
    whatsappGreeting:
      "Hi! I came across your website and would like to know more about your services.",
    instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() ?? "",
    mapsUrl: process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL?.trim() ?? "",
  },
  /**
   * TODO (Configuration): Replace these editable placeholder milestones with
   * verified founding dates, real academy history, and optional photography.
   */
  storyTimeline: [
    {
      id: "milestone-01",
      year: "[Add Year]",
      phase: "Chapter 01 · Beginnings",
      title: "The First Teaching Room",
      description:
        "Placeholder milestone — describe how Samson Music Academy first opened its doors, the founding motivation, and the early studio sessions.",
    },
    {
      id: "milestone-02",
      year: "[Add Year]",
      phase: "Chapter 02 · Craft & Curriculum",
      title: "Shaping a Guided Approach",
      description:
        "Placeholder milestone — share how your teaching philosophy evolved to blend foundational technique, listening skills, and personal expression.",
    },
    {
      id: "milestone-03",
      year: "[Add Year]",
      phase: "Chapter 03 · Expanding Access",
      title: "Connecting Studio & Online Learners",
      description:
        "Placeholder milestone — note when new instruments, ensemble practice, or live remote mentorship joined the academy programme.",
    },
    {
      id: "milestone-04",
      year: "[Present]",
      phase: "Chapter 04 · Today",
      title: "A Living Musical Community",
      description:
        "Placeholder milestone — highlight what defines the academy today and the environment students experience in every session.",
    },
  ] satisfies readonly StoryMilestone[],
} as const;

export type SiteConfig = typeof siteConfig;
