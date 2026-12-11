import { z } from "zod";
import { LEAD_STATUSES } from "@/constants";
import {
  extractYouTubeVideoId,
  getInstagramReelEmbedUrl,
} from "@/lib/cms/defaults";
import { sanitizeHttpUrl } from "@/lib/utils/format";

function isSafeImagePathOrUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  return sanitizeHttpUrl(trimmed) !== null;
}

function isSafeLinkPathOrUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#")) return trimmed.length > 1;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  return sanitizeHttpUrl(trimmed) !== null;
}

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => !val || sanitizeHttpUrl(val) !== null,
    "Please enter a valid http:// or https:// URL.",
  );

const optionalSafeImageSchema = z
  .string()
  .trim()
  .refine(
    (val) => !val || isSafeImagePathOrUrl(val),
    "Image must be a valid https:// URL or site-relative /path.",
  );

export const CLASS_ENROLLMENT_STATUSES = [
  "open",
  "waitlist",
  "full",
  "closed",
] as const;

export type ClassEnrollmentStatus = (typeof CLASS_ENROLLMENT_STATUSES)[number];

export const adminClassSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Class title must be at least 2 characters.")
    .max(80, "Class title must be at most 80 characters."),
  short_description: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters.")
    .max(240, "Short description must be at most 240 characters."),
  description: z
    .string()
    .trim()
    .min(15, "Full class description must be at least 15 characters.")
    .max(1200, "Description must be at most 1200 characters."),
  instrument_name: z
    .string()
    .trim()
    .min(2, "Instrument name is required.")
    .max(60, "Instrument name must be at most 60 characters."),
  instrument_description: z
    .string()
    .trim()
    .max(600, "Instrument description must be at most 600 characters."),
  instrument_image: optionalSafeImageSchema,
  instrument_info: z
    .string()
    .trim()
    .max(400, "Additional instrument information must be at most 400 characters."),
  category: z
    .string()
    .trim()
    .max(60, "Category must be at most 60 characters."),
  instructor_name: z
    .string()
    .trim()
    .max(80, "Instructor name must be at most 80 characters."),
  duration: z
    .string()
    .trim()
    .max(80, "Course duration must be at most 80 characters."),
  schedule: z
    .string()
    .trim()
    .max(120, "Class schedule must be at most 120 characters."),
  pricing: z
    .string()
    .trim()
    .max(60, "Pricing text must be at most 60 characters."),
  enrollment_status: z.enum(CLASS_ENROLLMENT_STATUSES, {
    error: "Please choose a valid enrollment status.",
  }),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(
          isSafeImagePathOrUrl,
          "Each image must be a valid https:// URL or site-relative /path.",
        ),
    )
    .max(8, "You can attach up to 8 images per class."),
  is_active: z.boolean(),
  display_order: z.coerce
    .number()
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(999, "Display order must be under 1000."),
});

export type AdminClassInput = z.infer<typeof adminClassSchema>;

export const TESTIMONIAL_RELATIONSHIPS = ["Student", "Parent"] as const;

export const adminTestimonialSchema = z.object({
  quote: z
    .string()
    .trim()
    .min(10, "Testimonial quote must be at least 10 characters.")
    .max(500, "Testimonial quote must be at most 500 characters."),
  author_label: z
    .string()
    .trim()
    .min(2, "Student or parent name is required.")
    .max(80, "Name must be at most 80 characters."),
  relationship: z
    .string()
    .trim()
    .refine(
      (val) => !val || val === "Student" || val === "Parent",
      "Relationship must be Student or Parent.",
    ),
  instrument: z
    .string()
    .trim()
    .min(2, "Instrument or class is required.")
    .max(60, "Instrument must be at most 60 characters."),
  avatar_url: optionalSafeImageSchema,
  is_active: z.boolean(),
  display_order: z.coerce
    .number()
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(999, "Display order must be under 1000."),
});

export type AdminTestimonialInput = z.infer<typeof adminTestimonialSchema>;

export const adminLeadUpdateSchema = z.object({
  id: z.string().uuid("Invalid lead identifier."),
  status: z.enum(LEAD_STATUSES, {
    error: "Please choose a valid lead status.",
  }),
  notes: z
    .string()
    .trim()
    .max(1000, "Internal notes must be at most 1000 characters.")
    .optional(),
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name must be at most 80 characters.")
    .optional(),
  phone: z
    .string()
    .trim()
    .max(25, "Phone number must be at most 25 characters.")
    .refine(
      (val) => !val || /^[\d+\s()-]{7,25}$/.test(val),
      "Enter a valid phone number.",
    )
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .optional(),
  instrument: z
    .string()
    .trim()
    .max(80, "Instrument must be at most 80 characters.")
    .optional(),
  preferred: z.enum(["offline", "online"]).optional(),
  location: z
    .string()
    .trim()
    .max(100, "Location must be at most 100 characters.")
    .optional(),
  event_type: z
    .string()
    .trim()
    .max(80, "Event type must be at most 80 characters.")
    .optional(),
  event_name: z
    .string()
    .trim()
    .max(120, "Event name must be at most 120 characters.")
    .optional(),
  event_date: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Invalid event date.",
    )
    .optional(),
  message: z
    .string()
    .trim()
    .max(1000, "Message must be at most 1000 characters.")
    .optional(),
});

export type AdminLeadUpdateInput = z.infer<typeof adminLeadUpdateSchema>;

export const adminStudioItemSchema = z.object({
  header: z
    .string()
    .trim()
    .min(2, "Event headline is required.")
    .max(120, "Headline must be at most 120 characters."),
  subheading: z
    .string()
    .trim()
    .max(120, "Subheading must be at most 120 characters.")
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .max(1500, "Description must be at most 1500 characters."),
  link: optionalSafeUrlSchema.optional().default(""),
  thumbnail_url: optionalSafeImageSchema.optional().default(""),
  bullet_points: z
    .array(z.string().trim().min(1, "Bullet point cannot be empty.").max(200))
    .max(20, "Maximum of 20 bullet points.")
    .optional()
    .default([]),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(isSafeImagePathOrUrl, "Please provide valid uploaded image URLs."),
    )
    .max(12, "Maximum of 12 event images.")
    .optional()
    .default([]),
  videos: z
    .array(
      z
        .string()
        .trim()
        .refine(isSafeImagePathOrUrl, "Please provide valid uploaded video URLs."),
    )
    .max(6, "Maximum of 6 event videos.")
    .optional()
    .default([]),
  is_active: z.boolean(),
  display_order: z.coerce
    .number()
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(999, "Display order must be under 1000."),
});

export type AdminStudioItemInput = z.input<typeof adminStudioItemSchema>;

export const classEventSchema = adminStudioItemSchema.extend({
  description: z
    .string()
    .trim()
    .min(5, "Event description is required.")
    .max(1500, "Description must be at most 1500 characters."),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(isSafeImagePathOrUrl, "Please provide valid uploaded image URLs."),
    )
    .min(1, "Please upload at least one event image.")
    .max(12, "Maximum of 12 event images."),
});

export type ClassEventInput = z.infer<typeof classEventSchema>;

export const storyMilestoneSchema = z.object({
  id: z.string().trim().min(1),
  year: z.string().trim().min(1, "Year or date label is required.").max(40),
  phase: z.string().trim().min(1, "Phase label is required.").max(60),
  title: z.string().trim().min(2, "Milestone title is required.").max(100),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(500, "Description must be at most 500 characters."),
  imageSrc: optionalSafeImageSchema.optional(),
  imageAlt: z.string().trim().max(140).optional(),
});

export const adminEditorialContentSchema = z.object({
  heroEyebrow: z.string().trim().min(2).max(80),
  heroHeadlineLead: z.string().trim().min(2).max(120),
  heroHeadlineAccent: z.string().trim().min(2).max(80),
  heroDescription: z.string().trim().min(10).max(400),
  aboutEyebrow: z.string().trim().min(2).max(80),
  aboutHeading: z.string().trim().min(2).max(120),
  aboutDescription: z.string().trim().min(10).max(600),
  storyIntro: z.string().trim().min(10).max(500),
  milestones: z.array(storyMilestoneSchema).min(1).max(12),
});

export type AdminEditorialContentInput = z.infer<
  typeof adminEditorialContentSchema
>;

export const adminContactSettingsSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(40, "Primary phone number must be at most 40 characters.")
    .refine(
      (val) => !val || /^[\d+\s()-]{7,40}$/.test(val),
      "Enter a valid phone number using digits, spaces, +, -, or parentheses.",
    ),
  alt_phone: z
    .string()
    .trim()
    .max(40, "Alternative phone number must be at most 40 characters.")
    .refine(
      (val) => !val || /^[\d+\s()-]{7,40}$/.test(val),
      "Enter a valid alternative phone number using digits, spaces, +, -, or parentheses.",
    )
    .optional(),
  email: z
    .string()
    .trim()
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "Please enter a valid email address.",
    ),
  address: z
    .string()
    .trim()
    .max(300, "Business address must be at most 300 characters."),
  operating_hours: z
    .string()
    .trim()
    .max(240, "Operating hours must be at most 240 characters.")
    .optional(),
  whatsapp_number: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const digits = val.replace(/[^\d]/g, "");
      return digits.length >= 8 && digits.length <= 15;
    }, "WhatsApp number must include country code (8-15 digits)."),
  whatsapp_greeting: z
    .string()
    .trim()
    .max(300, "Greeting message must be at most 300 characters."),
  instagram_url: optionalSafeUrlSchema,
  maps_url: optionalSafeUrlSchema,
  branches: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        name: z.string().trim().min(2, "Branch name is required.").max(80),
        location: z
          .string()
          .trim()
          .min(2, "Branch location is required.")
          .max(160),
        mapsUrl: z
          .string()
          .trim()
          .min(1, "Google Maps URL is required.")
          .refine(
            (val) => sanitizeHttpUrl(val) !== null,
            "Please enter a valid Google Maps URL starting with https:// or http://.",
          ),
        isSearchFallback: z.boolean().optional(),
      }),
    )
    .max(6)
    .optional(),
});

export type AdminContactSettingsInput = z.infer<
  typeof adminContactSettingsSchema
>;

export const adminGeneralSettingsSchema = z.object({
  academy_name: z
    .string()
    .trim()
    .min(2, "Academy name is required.")
    .max(100, "Academy name must be at most 100 characters."),
  short_name: z
    .string()
    .trim()
    .min(2, "Short name is required.")
    .max(40, "Short name must be at most 40 characters."),
  site_description: z
    .string()
    .trim()
    .min(10, "Site description must be at least 10 characters.")
    .max(320, "Site description must be at most 320 characters."),
  logo_url: optionalSafeImageSchema.optional(),
  enquiry_popup_enabled: z.boolean(),
});

export type AdminGeneralSettingsInput = z.infer<
  typeof adminGeneralSettingsSchema
>;

export const adminProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Administrator name must be at least 2 characters.")
    .max(80, "Administrator name must be at most 80 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  avatar_url: optionalSafeImageSchema.optional(),
});

export type AdminProfileInput = z.infer<typeof adminProfileSchema>;

export const adminChangePasswordSchema = z
  .object({
    current_password: z
      .string()
      .min(1, "Current password is required to authorize this change."),
    new_password: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(72, "New password must be at most 72 characters.")
      .regex(
        /^(?=.*[A-Za-z])(?=.*\d).+$/,
        "New password must include at least one letter and one number.",
      ),
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ["confirm_password"],
    message: "New password and confirmation do not match.",
  });

export type AdminChangePasswordInput = z.infer<typeof adminChangePasswordSchema>;

export const SOCIAL_PLATFORMS = [
  "instagram",
  "youtube",
  "facebook",
  "linkedin",
  "x",
  "spotify",
  "other",
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const adminSocialLinkSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS, {
    error: "Please select a valid social platform.",
  }),
  label: z
    .string()
    .trim()
    .min(2, "Display label is required.")
    .max(60, "Label must be at most 60 characters."),
  handle: z
    .string()
    .trim()
    .max(80, "Handle must be at most 80 characters."),
  url: z
    .string()
    .trim()
    .min(1, "Profile URL is required.")
    .refine(
      (val) => sanitizeHttpUrl(val) !== null,
      "Please enter a valid http:// or https:// profile URL.",
    ),
  is_active: z.boolean(),
  display_order: z.coerce
    .number()
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(999, "Display order must be under 1000."),
});

export type AdminSocialLinkInput = z.infer<typeof adminSocialLinkSchema>;

/* -------------------------------------------------------------------------- */
/*                     Website Content Management Schemas                     */
/* -------------------------------------------------------------------------- */

const cmsImageAssetRefSchema = z.object({
  src: z
    .string()
    .trim()
    .refine(
      isSafeImagePathOrUrl,
      "Image must be a valid https:// URL or site-relative /path.",
    ),
  alt: z.string().trim().min(1, "Image description / alt text is required.").max(200),
});

const cmsLinkRefSchema = z
  .string()
  .trim()
  .refine(
    isSafeLinkPathOrUrl,
    "Link must be an anchor (#section), relative path (/page), or https:// URL.",
  );

export const cmsHomepageSchema = z.object({
  eyebrow: z.string().trim().min(2, "Subtitle / eyebrow is required.").max(80),
  headlineLine1: z.string().trim().min(1, "Headline line 1 is required.").max(80),
  headlineLine2: z.string().trim().min(1, "Headline line 2 is required.").max(80),
  headlineAccent: z.string().trim().min(1, "Accent line is required.").max(80),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(600),
  supportingText: z.string().trim().max(120).optional(),
  primaryCtaText: z.string().trim().min(2, "Primary button label is required.").max(50),
  primaryCtaHref: cmsLinkRefSchema,
  secondaryCtaText: z.string().trim().min(2, "Secondary button label is required.").max(50),
  secondaryCtaHref: cmsLinkRefSchema,
  featuredTitle: z.string().trim().min(2, "Featured card eyebrow is required.").max(60),
  featuredSubtitle: z.string().trim().min(2, "Featured card title is required.").max(80),
  featuredImage: z
    .string()
    .trim()
    .refine(isSafeImagePathOrUrl, "Featured image is required."),
  featuredImageAlt: z.string().trim().min(2, "Featured image alt text is required.").max(200),
  featuredLink: cmsLinkRefSchema,
  backgroundImages: z
    .array(cmsImageAssetRefSchema)
    .min(1, "At least one background image is required.")
    .max(8),
});

export type CmsHomepageInput = z.infer<typeof cmsHomepageSchema>;

export const cmsAboutSchema = z.object({
  eyebrow: z.string().trim().min(2, "Section eyebrow is required.").max(80),
  headingLine1: z.string().trim().min(2, "Heading lead is required.").max(100),
  headingAccent: z.string().trim().min(1, "Heading accent word is required.").max(60),
  paragraphs: z
    .array(z.string().trim().min(10, "Paragraphs must be at least 10 characters.").max(800))
    .min(1, "At least one paragraph is required.")
    .max(6),
  highlightStatement: z.string().trim().max(240).optional(),
  supportingPoints: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(80),
        description: z.string().trim().min(4).max(240),
      }),
    )
    .max(6)
    .optional(),
  images: z
    .array(cmsImageAssetRefSchema)
    .min(1, "Include at least one showcase image.")
    .max(3, "About Us collage supports up to 3 featured images."),
});

export type CmsAboutInput = z.infer<typeof cmsAboutSchema>;

export const cmsStorySchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(2, "Story heading is required.").max(100),
  intro: z.string().trim().min(10, "Story introduction is required.").max(800),
  milestones: z.array(storyMilestoneSchema).min(1).max(16),
});

export type CmsStoryInput = z.infer<typeof cmsStorySchema>;

export const cmsClassesStudioSchema = z.object({
  classesEyebrow: z.string().trim().min(2, "Classes eyebrow is required.").max(80),
  classesHeading: z.string().trim().min(2, "Classes heading is required.").max(80),
  classesHeadingAccent: z.string().trim().min(1, "Classes accent is required.").max(60),
  classesDescription: z.string().trim().min(10, "Classes description is required.").max(400),
  studioEyebrow: z.string().trim().min(2, "Studio eyebrow is required.").max(80),
  studioHeading: z.string().trim().min(2, "Studio heading is required.").max(80),
  studioHeadingAccent: z.string().trim().min(1, "Studio accent is required.").max(60),
  studioDescription: z.string().trim().min(10, "Studio description is required.").max(600),
  studioSupportingNote: z.string().trim().max(500),
  studioSupportingImages: z.array(cmsImageAssetRefSchema).max(6),
});

export type CmsClassesStudioInput = z.infer<typeof cmsClassesStudioSchema>;

export const cmsFooterSchema = z.object({
  description: z.string().trim().min(10, "Footer description is required.").max(400),
  copyrightText: z.string().trim().min(4, "Copyright text is required.").max(180),
  supportingLinks: z
    .array(
      z.object({
        label: z.string().trim().min(2, "Link label is required.").max(50),
        href: cmsLinkRefSchema,
      }),
    )
    .max(8, "Maximum of 8 supporting footer links."),
});

export type CmsFooterInput = z.infer<typeof cmsFooterSchema>;

export const MEDIA_SECTION_TAGS = [
  "general",
  "homepage",
  "about",
  "story",
  "studio",
  "gallery",
  "performances",
  "events",
] as const;

export type MediaSectionTag = (typeof MEDIA_SECTION_TAGS)[number];

export const cmsMediaAssetSchema = z.object({
  title: z.string().trim().min(2, "Media title is required.").max(120),
  description: z.string().trim().max(400),
  alt_text: z.string().trim().max(200),
  file_url: z
    .string()
    .trim()
    .refine(isSafeImagePathOrUrl, "A valid uploaded file URL is required."),
  storage_bucket: z.enum(["class-media", "cms-media"]).default("class-media"),
  storage_path: z.string().trim().max(300).optional(),
  media_type: z.enum(["image", "video"]).default("image"),
  section_tag: z.enum(MEDIA_SECTION_TAGS).default("general"),
});

export type CmsMediaAssetInput = z.infer<typeof cmsMediaAssetSchema>;

export const GALLERY_MEDIA_TYPES = [
  "image",
  "video_upload",
  "youtube",
  "instagram_reel",
] as const;

export type GalleryMediaType = (typeof GALLERY_MEDIA_TYPES)[number];

export const cmsGalleryItemSchema = z
  .object({
    title: z.string().trim().min(2, "Heading is required.").max(120),
    subheading: z.string().trim().max(160).optional().default(""),
    description: z.string().trim().max(800),
    media_type: z.enum(GALLERY_MEDIA_TYPES),
    media_url: z.string().trim().min(1, "Media file or URL is required."),
    thumbnail_url: optionalSafeImageSchema,
    category: z.string().trim().max(60),
    is_published: z.boolean(),
    display_order: z.coerce
      .number()
      .int("Display order must be a whole number.")
      .min(0, "Display order must be 0 or greater.")
      .max(999, "Display order must be under 1000."),
  })
  .superRefine((val, ctx) => {
    if (val.media_type === "image" || val.media_type === "video_upload") {
      if (!isSafeImagePathOrUrl(val.media_url)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["media_url"],
          message: "Please upload a file or provide a valid https:// or /path URL.",
        });
      }
      return;
    }

    if (val.media_type === "youtube" && !extractYouTubeVideoId(val.media_url)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["media_url"],
        message: "Enter a valid YouTube watch, Shorts, or youtu.be video URL.",
      });
    }

    if (
      val.media_type === "instagram_reel" &&
      !getInstagramReelEmbedUrl(val.media_url)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["media_url"],
        message: "Enter a valid Instagram Reel URL (instagram.com/reel/...).",
      });
    }
  });

export type CmsGalleryItemInput = z.input<typeof cmsGalleryItemSchema>;

export const classPerformanceSchema = z
  .object({
    title: z.string().trim().min(2, "Performance heading is required.").max(120),
    subheading: z.string().trim().max(160).optional().default(""),
    description: z
      .string()
      .trim()
      .min(5, "Performance description is required.")
      .max(800),
    media_type: z.enum(GALLERY_MEDIA_TYPES),
    media_url: z.string().trim().min(1, "Please upload an image or video."),
    thumbnail_url: optionalSafeImageSchema.optional().default(""),
    category: z.string().trim().max(60).optional().default(""),
    is_published: z.boolean(),
    display_order: z.coerce
      .number()
      .int("Display order must be a whole number.")
      .min(0, "Display order must be 0 or greater.")
      .max(999, "Display order must be under 1000."),
  })
  .superRefine((val, ctx) => {
    if (val.media_type === "image" || val.media_type === "video_upload") {
      if (!isSafeImagePathOrUrl(val.media_url)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["media_url"],
          message: "Please upload an image or video file.",
        });
      }
    }
  });

export type ClassPerformanceInput = z.infer<typeof classPerformanceSchema>;
