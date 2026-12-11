import { siteConfig, type StoryMilestone } from "@/lib/config/site";

export const CMS_SECTION_KEYS = [
  "homepage",
  "about_us",
  "our_story",
  "classes_studio",
  "footer",
] as const;

export type CmsSectionKey = (typeof CMS_SECTION_KEYS)[number];

export interface CmsImageAssetRef {
  src: string;
  alt: string;
  objectPosition?: string;
}

export interface CmsHomepageContent {
  eyebrow: string;
  headlineLine1: string;
  headlineLine2: string;
  headlineAccent: string;
  description: string;
  supportingText?: string;
  primaryCtaText: string;
  primaryCtaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  featuredTitle: string;
  featuredSubtitle: string;
  featuredImage: string;
  featuredImageAlt: string;
  featuredLink: string;
  backgroundImages: CmsImageAssetRef[];
}

export interface CmsAboutSupportingPoint {
  title: string;
  description: string;
}

export interface CmsAboutContent {
  eyebrow: string;
  headingLine1: string;
  headingAccent: string;
  paragraphs: string[];
  highlightStatement?: string;
  supportingPoints?: CmsAboutSupportingPoint[];
  images: CmsImageAssetRef[];
}

export interface CmsStoryMilestoneInput {
  id: string;
  year: string;
  phase: string;
  title: string;
  description: string;
  imageSrc?: string;
  imageAlt?: string;
  imageObjectPosition?: string;
}

export interface CmsStoryContent {
  eyebrow?: string;
  heading: string;
  intro: string;
  milestones: CmsStoryMilestoneInput[];
}

export interface CmsClassesStudioContent {
  classesEyebrow: string;
  classesHeading: string;
  classesHeadingAccent: string;
  classesDescription: string;
  studioEyebrow: string;
  studioHeading: string;
  studioHeadingAccent: string;
  studioDescription: string;
  studioSupportingNote: string;
  studioSupportingImages: CmsImageAssetRef[];
}

export interface CmsFooterLinkItem {
  label: string;
  href: string;
}

export interface CmsFooterContent {
  description: string;
  copyrightText: string;
  supportingLinks: CmsFooterLinkItem[];
}

export interface PublicCmsBundle {
  homepage: CmsHomepageContent;
  about: CmsAboutContent;
  story: CmsStoryContent;
  classesStudio: CmsClassesStudioContent;
  footer: CmsFooterContent;
}

export interface PublicGalleryItem {
  id: string;
  title: string;
  subheading: string | null;
  description: string | null;
  mediaType: "image" | "video_upload" | "youtube" | "instagram_reel";
  mediaUrl: string;
  thumbnailUrl: string | null;
  category: string | null;
}

export interface PublicEventItem {
  id: string;
  header: string;
  subheading: string | null;
  description: string | null;
  bulletPoints: string[];
  images: string[];
  videos: string[];
  thumbnailUrl: string | null;
  safeLink: string | null;
}

export function getDefaultHomepageContent(): CmsHomepageContent {
  return {
    eyebrow: "SAMSON'S MUSIC ACADEMY",
    headlineLine1: "Where Music",
    headlineLine2: "Becomes",
    headlineAccent: "Your Language.",
    description:
      "Every individual has a rhythm waiting to be discovered. At Samson's Music Academy, we bring that rhythm to life through music education, personal guidance and the freedom to express yourself.\n\nWhether you're picking up an instrument for the first time or refining your musical abilities, your journey starts here.",
    supportingText: "Learn. Create. Express. Perform.",
    primaryCtaText: "Explore Our Classes",
    primaryCtaHref: "#classes",
    secondaryCtaText: "Discover Our Story",
    secondaryCtaHref: "#our-story",
    featuredTitle: "SAMSON'S MUSIC ACADEMY",
    featuredSubtitle: "Learn. Create. Express. Perform.",
    featuredImage: "/images/academy/hero-featured-conservatory.webp",
    featuredImageAlt:
      "Sunlit conservatory recital room with grand piano and acoustic cello",
    featuredLink: "#classes",
    backgroundImages: [
      {
        src: "/images/music-hero-background.webp",
        alt: "Deep navy conservatory backdrop adorned with drifting antique gold musical notes",
      },
      {
        src: "/images/studio/studio-recital-hall.webp",
        alt: "Daylight timber recital hall with grand piano and warm walnut panelling",
      },
      {
        src: "/images/classes/class-piano.webp",
        alt: "Musician practicing at a warm acoustic grand piano beside sunlit conservatory windows",
      },
      {
        src: "/images/studio/studio-recording-suite.webp",
        alt: "Boutique acoustic recording and mixing suite in midnight navy and brushed walnut",
      },
    ],
  };
}

export function getDefaultAboutContent(): CmsAboutContent {
  return {
    eyebrow: "GET TO KNOW US",
    headingLine1: "More Than a Music Academy.",
    headingAccent: "A Place to Find Your Voice.",
    paragraphs: [
      "Samson's Music Academy is a space built around the belief that music is for everyone.",
      "We bring together aspiring musicians, passionate learners and experienced guidance to create an environment where individuals can explore their musical interests and develop their abilities.",
      "From the first note on a piano to the confidence of performing in front of an audience, we believe every musical journey deserves the right guidance, patience and encouragement.",
      "Our approach goes beyond simply teaching instruments. We focus on helping students understand music, develop discipline, explore creativity and discover their own artistic expression.",
    ],
    highlightStatement:
      "We teach the person first and the instrument second.",
    supportingPoints: [
      {
        title: "Personalised Learning",
        description:
          "Every student has a different pace, ability and musical interest.",
      },
      {
        title: "Creative Expression",
        description:
          "Music is not just about playing correctly. It's about expressing yourself.",
      },
      {
        title: "Continuous Growth",
        description:
          "Building confidence and developing musical skills through consistent practice.",
      },
    ],
    images: [
      {
        src: "/images/academy/about-mentorship.webp",
        alt: "Music instructor presenting an academy certificate and trophy to a smiling student in front of the Samson's Music Academy backdrop",
        objectPosition: "50% 50%",
      },
      {
        src: "/images/academy/about-community.webp",
        alt: "Aspiring musicians, learners, and mentors gathered together at Samson's Music Academy",
        objectPosition: "50% 50%",
      },
      {
        src: "/images/academy/about-studio.webp",
        alt: "Samson's Music Academy learning space equipped with acoustic and electric guitars, keyboard, and drums",
        objectPosition: "50% 50%",
      },
    ],
  };
}

export function getDefaultStoryContent(): CmsStoryContent {
  return {
    eyebrow: "THE JOURNEY BEHIND THE MUSIC",
    heading: "Every Great Melody Begins With a Single Note.",
    intro:
      "Samson's Music Academy is built around a simple idea: music has the power to bring people together, inspire creativity and transform the way we express ourselves.\n\nWhat begins as curiosity can grow into a lifelong passion. What starts as a few simple notes can become a beautiful expression of individuality.\n\nThe academy aims to make that journey meaningful by creating a supportive learning environment where students can discover their potential, develop their skills and experience the joy of music.",
    milestones: siteConfig.storyTimeline.map((item: StoryMilestone) => ({
      id: item.id,
      year: item.year,
      phase: item.phase,
      title: item.title,
      description: item.description,
      imageSrc: item.image?.src,
      imageAlt: item.image?.alt,
      imageObjectPosition: item.image?.objectPosition,
    })),
  };
}

export function toPublicStoryMilestones(
  milestones: CmsStoryMilestoneInput[],
): StoryMilestone[] {
  return milestones.map((item) => ({
    id: item.id,
    year: item.year,
    phase: item.phase,
    title: item.title,
    description: item.description,
    image: item.imageSrc?.trim()
      ? {
          src: item.imageSrc.trim(),
          alt: item.imageAlt?.trim() || item.title,
          objectPosition: item.imageObjectPosition?.trim() || undefined,
        }
      : undefined,
  }));
}

export function getDefaultClassesStudioContent(): CmsClassesStudioContent {
  return {
    classesEyebrow: "FIND YOUR INSTRUMENT",
    classesHeading: "Discover the Music",
    classesHeadingAccent: "Within You.",
    classesDescription:
      "Whether you are a beginner or someone looking to refine existing skills, explore a learning experience that moves at your pace.",
    studioEyebrow: "LIFE BEYOND LESSONS",
    studioHeading: "The Stage Is Where Learning",
    studioHeadingAccent: "Comes Alive.",
    studioDescription:
      "Music is meant to be shared.\n\nAt Samson's Music Academy, events and musical gatherings can become opportunities for students to showcase their progress, gain performance experience and celebrate their passion for music.\n\nFrom student performances to collaborative musical experiences, every event can create memories that last beyond the classroom.",
    studioSupportingNote: "",
    studioSupportingImages: [
      {
        src: "/images/academy/events-quiz-mania-group.webp",
        alt: "Students, families, and mentors celebrating with certificates and trophies at Samson's Music Academy",
        objectPosition: "50% 50%",
      },
      {
        src: "/images/academy/events-first-prize-celebration.webp",
        alt: "Showcase participants and mentor celebrating a first-place academy event award",
        objectPosition: "50% 50%",
      },
      {
        src: "/images/academy/events-young-performer-award.webp",
        alt: "Young student with parents and mentor holding a trophy and certificate at an academy event",
        objectPosition: "50% 50%",
      },
    ],
  };
}

export function getDefaultFooterContent(): CmsFooterContent {
  return {
    description: siteConfig.description,
    copyrightText: `© ${siteConfig.copyrightYear} ${siteConfig.name}. All rights reserved.`,
    supportingLinks: [],
  };
}

export function getDefaultCmsBundle(): PublicCmsBundle {
  return {
    homepage: getDefaultHomepageContent(),
    about: getDefaultAboutContent(),
    story: getDefaultStoryContent(),
    classesStudio: getDefaultClassesStudioContent(),
    footer: getDefaultFooterContent(),
  };
}

/**
 * Extracts a safe 11-character YouTube video ID from standard watch, short,
 * share, or embed URLs. Returns null for malformed or unsupported hosts.
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const candidate = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const watchId = url.searchParams.get("v") ?? "";
      if (/^[A-Za-z0-9_-]{11}$/.test(watchId)) {
        return watchId;
      }

      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live")
      ) {
        return /^[A-Za-z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export function getYouTubeThumbnailUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

/**
 * Validates Instagram Reel / Post / TV URLs and returns a canonical embed URL.
 */
export function getInstagramReelEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host !== "instagram.com" && host !== "m.instagram.com") {
      return null;
    }

    const parts = url.pathname.split("/").filter(Boolean);
    if (
      parts.length >= 2 &&
      (parts[0] === "reel" || parts[0] === "reels" || parts[0] === "p")
    ) {
      const shortcode = parts[1];
      if (/^[A-Za-z0-9_-]{5,40}$/.test(shortcode)) {
        const normalizedKind = parts[0] === "p" ? "p" : "reel";
        return `https://www.instagram.com/${normalizedKind}/${shortcode}/embed`;
      }
    }

    return null;
  } catch {
    return null;
  }
}
