import { z } from "zod";
import { sanitizeHttpUrl } from "@/lib/utils/format";

export const OTHER_INSTRUMENT_OPTION = "Other" as const;

export const PREFERRED_MODES = ["offline", "online"] as const;
export type PreferredMode = (typeof PREFERRED_MODES)[number];

export const DEFAULT_EVENT_TYPES = [
  "Music Classes / Trial Demo",
  "Live Acoustic Performance",
  "Private Recital & Concert",
  "Corporate & Gala Event",
  "Wedding & Reception Music",
  "Workshop / Masterclass",
  "Studio Recording / Ensemble",
  "Other",
] as const;

/**
 * Normalizes an Indian mobile number by stripping spaces, hyphens, and an
 * optional leading `+91` prefix. Returns `null` if disallowed characters appear.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "";
  }

  if (!/^(?:\+91[\s-]*)?[\d\s-]+$/.test(trimmed)) {
    return null;
  }

  const withoutPrefix = trimmed.startsWith("+91")
    ? trimmed.slice(3)
    : trimmed;

  return withoutPrefix.replace(/[\s-]+/g, "");
}

/**
 * Builds the deduplicated list of allowed instrument options from active
 * `music_classes` names, always appending `"Other"`.
 */
export function buildAllowedInstruments(
  activeClassNames: readonly string[],
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];

  for (const rawName of activeClassNames) {
    const trimmed = rawName.trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === OTHER_INSTRUMENT_OPTION.toLowerCase()
    ) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      options.push(trimmed);
    }
  }

  options.push(OTHER_INSTRUMENT_OPTION);
  return options;
}

const indianPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .refine((val) => normalizeIndianPhone(val) !== null, {
    message:
      "Enter a valid Indian mobile number using digits only (optional +91 prefix).",
  })
  .transform((val) => normalizeIndianPhone(val) ?? "")
  .refine((digits) => digits.length === 10, {
    message: "Phone number must contain exactly 10 digits.",
  })
  .refine((digits) => /^[6-9]\d{9}$/.test(digits), {
    message: "Indian mobile numbers must start with a digit between 6 and 9.",
  });

const optionalDateSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
    "Please choose a valid event date.",
  );

/**
 * Shared Form Lead validation schema used by Contact Us, Website Popup, and
 * Event Inquiry forms (`lead_source = "form"`).
 */
export function createContactFormSchema(allowedInstruments?: readonly string[]) {
  const allowedSet = allowedInstruments
    ? new Set(buildAllowedInstruments(allowedInstruments))
    : null;

  return z.object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required.")
      .min(2, "Name must be at least 2 characters.")
      .max(60, "Name must be at most 60 characters."),
    phone: indianPhoneSchema,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Email is required.")
      .email("Please enter a valid email address."),
    eventType: z
      .string()
      .trim()
      .min(2, "Please select an event or enquiry type.")
      .max(80, "Event type must be at most 80 characters."),
    eventName: z
      .string()
      .trim()
      .max(120, "Event name must be at most 120 characters.")
      .optional(),
    eventDate: optionalDateSchema,
    instrument: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || !allowedSet || allowedSet.has(val), {
        message: "Please select a valid instrument option.",
      }),
    preferred: z
      .enum(PREFERRED_MODES, {
        error: "Please choose either offline or online.",
      })
      .optional(),
    location: z
      .string()
      .trim()
      .max(100, "Location must be at most 100 characters.")
      .optional(),
    message: z
      .string()
      .trim()
      .min(5, "Please share your inquiry or requirements (at least 5 characters).")
      .max(1000, "Message must be at most 1000 characters."),
  });
}

export const contactFormSchema = createContactFormSchema();

export type ContactFormValues = z.infer<typeof contactFormSchema>;
export type ContactFormInput = z.input<typeof contactFormSchema>;

/**
 * Lightweight Link Lead capture schema (`lead_source = "link"`):
 * Requires visitor email + explicit consent + safe external destination URL;
 * name, phone number, and event name are optional/pre-populated.
 */
export const linkLeadSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address."),
  name: z
    .string()
    .trim()
    .max(80, "Name must be at most 80 characters.")
    .optional(),
  phone: z
    .string()
    .trim()
    .max(25, "Phone number must be at most 25 characters.")
    .refine(
      (val) => !val || /^[\d+\s()-]{7,25}$/.test(val),
      "Enter a valid phone number using digits, spaces, +, -, or parentheses.",
    )
    .optional(),
  eventName: z
    .string()
    .trim()
    .max(120, "Event name must be at most 120 characters.")
    .optional(),
  destinationUrl: z
    .string()
    .trim()
    .min(1, "Destination URL is required.")
    .refine(
      (val) => sanitizeHttpUrl(val) !== null,
      "Invalid external destination URL.",
    ),
  consent: z.literal(true, {
    error: "Please confirm consent before continuing to the booking link.",
  }),
});

export type LinkLeadValues = z.infer<typeof linkLeadSchema>;
export type LinkLeadInput = z.input<typeof linkLeadSchema>;
