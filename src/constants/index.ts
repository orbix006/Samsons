import type { LeadStatus, UserRole } from "@/types";

/**
 * Shared application constants placeholders.
 */
export const USER_ROLES: readonly UserRole[] = [
  "admin",
  "instructor",
  "student",
] as const;

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "new",
  "contacted",
  "enrolled",
  "archived",
] as const;
