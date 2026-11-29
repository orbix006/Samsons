import type { UserRole } from "@/types";

/**
 * Role and permission guard placeholders.
 *
 * Centralizes authorization checks (e.g., admin route and mutation guards)
 * separately from UI components.
 */
export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

export function canManageClasses(role: UserRole | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageStudio(role: UserRole | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageLeads(role: UserRole | null | undefined): boolean {
  return isAdminRole(role);
}
