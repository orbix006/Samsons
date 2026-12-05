import { z } from "zod";

export const OTHER_INSTRUMENT_OPTION = "Other" as const;

export const PREFERRED_MODES = ["offline", "online"] as const;
export type PreferredMode = (typeof PREFERRED_MODES)[number];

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
    if (!trimmed || trimmed.toLowerCase() === OTHER_INSTRUMENT_OPTION.toLowerCase()) {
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

/**
 * Creates the shared contact form Zod schema.
 *
 * - On the client, pass the active class names fetched on the server (or omit
 *   when checking structural validity alongside controlled select options).
 * - On the server (`POST /api/leads`), always pass the live active
 *   `music_classes` names from Supabase so arbitrary values are rejected.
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
    instrument: z
      .string()
      .trim()
      .min(1, "Please select an instrument you want to learn.")
      .refine((val) => (allowedSet ? allowedSet.has(val) : true), {
        message: "Please select a valid instrument option.",
      }),
    preferred: z.enum(PREFERRED_MODES, {
      error: "Please choose either offline or online.",
    }),
    location: z
      .string()
      .trim()
      .min(1, "Location is required.")
      .min(2, "Location must be at least 2 characters.")
      .max(100, "Location must be at most 100 characters."),
    message: z
      .string()
      .trim()
      .max(1000, "Additional message must be at most 1000 characters.")
      .optional(),
  });
}

/**
 * Base shared contact schema (6 required visible fields).
 */
export const contactFormSchema = createContactFormSchema();

export type ContactFormValues = z.infer<typeof contactFormSchema>;
export type ContactFormInput = z.input<typeof contactFormSchema>;
