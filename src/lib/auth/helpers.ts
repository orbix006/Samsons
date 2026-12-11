import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logSecurityEvent } from "@/lib/utils/logger";
import type { UserRole } from "@/types";

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  lastSignInAt: string | null;
  role: UserRole | null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

function normalizeUserRole(rawRole: unknown): UserRole | null {
  if (typeof rawRole !== "string") return null;
  const normalized = rawRole.trim().toLowerCase();
  if (
    normalized === "admin" ||
    normalized === "user" ||
    normalized === "instructor" ||
    normalized === "student"
  ) {
    return normalized;
  }
  return null;
}

function readServerAppRole(user: User): UserRole | null {
  return normalizeUserRole(user.app_metadata?.role);
}

function readProfileDisplayName(user: User): string | null {
  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === "string" && fullName.trim()) {
    return fullName.trim();
  }
  const name = user.user_metadata?.name;
  if (typeof name === "string" && name.trim()) {
    return name.trim();
  }
  return null;
}

function readProfileAvatarUrl(user: User): string | null {
  const avatar = user.user_metadata?.avatar_url;
  if (typeof avatar === "string" && avatar.trim()) {
    return avatar.trim();
  }
  return null;
}

export async function resolveVerifiedUserRole(user: User): Promise<{
  role: UserRole | null;
  fullName: string | null;
  avatarUrl: string | null;
}> {
  let fullName = readProfileDisplayName(user);
  let avatarUrl = readProfileAvatarUrl(user);

  try {
    const supabase = await createClient();

    // 1. Prefer database `profiles` row (server-verified role, display name, and avatar)
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileError && profile) {
      if (profile.full_name?.trim()) {
        fullName = profile.full_name.trim();
      }
      const dbAvatar = (profile as { avatar_url?: string | null }).avatar_url;
      if (typeof dbAvatar === "string" && dbAvatar.trim()) {
        avatarUrl = dbAvatar.trim();
      }
      const dbRole = normalizeUserRole(profile.role);
      if (dbRole) {
        return { role: dbRole, fullName, avatarUrl };
      }
    }

    // 2. Fallback to existing `is_admin()` RPC signature if defined in Supabase
    const { data: isAdminRpc, error: rpcError } = await supabase.rpc("is_admin");
    if (!rpcError && isAdminRpc === true) {
      return { role: "admin", fullName, avatarUrl };
    }
  } catch {
    // Continue to fail-closed check below.
  }

  // 3. Fallback only to server-controlled `app_metadata.role` (never `user_metadata`)
  const appRole = readServerAppRole(user);
  return { role: appRole, fullName, avatarUrl };
}

/**
 * Reads and verifies the current authenticated Supabase user on the server
 * via `supabase.auth.getUser()`. Returns `null` for guests or expired sessions.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Reads the current authenticated user and server-verified role summary.
 * Returns `null` for guests. Never reads roles from browser storage or
 * user-editable `user_metadata`.
 */
export async function getCurrentAuthSummary(): Promise<{
  id: string;
  email: string | null;
  fullName: string | null;
  isAdmin: boolean;
} | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const { role, fullName } = await resolveVerifiedUserRole(user);

  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    isAdmin: role === "admin",
  };
}

/**
 * Enforces an authenticated user on the server.
 * Redirects unauthenticated guests to `/auth`.
 */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth");
  }
  return user;
}

/**
 * Enforces RBAC admin authorization on the server.
 * Fail-closed: guests redirect to `/auth`, non-admins (`role !== "admin"`) redirect to `/`.
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth");
  }

  const { role, fullName, avatarUrl } = await resolveVerifiedUserRole(user);

  if (role !== "admin") {
    logSecurityEvent("auth.unauthorized_admin_attempt", {
      userId: user.id,
      role: role ?? "none",
    });
    redirect("/403");
  }

  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    avatarUrl,
    lastSignInAt: user.last_sign_in_at ?? null,
    role,
  };
}
