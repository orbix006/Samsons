import { z } from "zod";
import { LEAD_STATUSES } from "@/constants";
import { sanitizeHttpUrl } from "@/lib/utils/format";

function isSafeImagePathOrUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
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
    .min(2, "Instrument or programme is required.")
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
    .min(7, "Phone number must be at least 7 characters.")
    .max(25, "Phone number must be at most 25 characters.")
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
    .min(2, "Instrument is required.")
    .max(80, "Instrument must be at most 80 characters.")
    .optional(),
  preferred: z.enum(["offline", "online"]).optional(),
  location: z
    .string()
    .trim()
    .min(2, "Location must be at least 2 characters.")
    .max(100, "Location must be at most 100 characters.")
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
    .min(2, "Studio space title is required.")
    .max(100, "Title must be at most 100 characters."),
  subheading: z
    .string()
    .trim()
    .max(120, "Subheading must be at most 120 characters."),
  description: z
    .string()
    .trim()
    .max(700, "Description must be at most 700 characters."),
  link: optionalSafeUrlSchema,
  thumbnail_url: optionalSafeImageSchema,
  is_active: z.boolean(),
  display_order: z.coerce
    .number()
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(999, "Display order must be under 1000."),
});

export type AdminStudioItemInput = z.infer<typeof adminStudioItemSchema>;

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
    .max(40, "Phone number must be at most 40 characters.")
    .refine(
      (val) => !val || /^[\d+\s()-]{7,40}$/.test(val),
      "Enter a valid phone number using digits, spaces, +, -, or parentheses.",
    ),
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
    .max(300, "Address must be at most 300 characters."),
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
  enquiry_popup_enabled: z.boolean(),
});

export type AdminGeneralSettingsInput = z.infer<
  typeof adminGeneralSettingsSchema
>;
