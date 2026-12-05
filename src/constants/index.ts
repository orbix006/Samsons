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
  "interested",
  "trial_scheduled",
  "converted",
  "not_interested",
  "closed",
] as const;

export const VISITOR_RETENTION_DAYS = 90;
