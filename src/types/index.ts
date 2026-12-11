/**
 * Shared application TypeScript domain type placeholders.
 */

export type UserRole = "admin" | "user" | "student" | "instructor";

export type LeadStatus =
  | "new"
  | "contacted"
  | "interested"
  | "trial_scheduled"
  | "converted"
  | "not_interested"
  | "closed";

export interface MusicClass {
  id: string;
  title: string;
  slug: string;
  instrument: string;
  level: string;
  isPublished: boolean;
}

export interface StudioProfile {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  instrument?: string;
  message: string;
  status: LeadStatus;
  createdAt: string;
}
