import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  role: UserRole | null;
}

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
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
 * Returns `null` for guests. Never reads roles from browser storage.
 */
export async function getCurrentAuthSummary(): Promise<{
  id: string;
  email: string | null;
  isAdmin: boolean;
} | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  // Fail closed (`isAdmin: false`) until `profiles` and `is_admin()` are
  // connected and verified against the Supabase database.
  return {
    id: user.id,
    email: user.email ?? null,
    isAdmin: false,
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
 * Enforces admin authorization on the server.
 *
 * Fail-closed until the existing Supabase `profiles` table columns and
 * `is_admin()` RPC signature are inspected and generated in `database.types.ts`.
 * - Guest -> redirects to `/auth`
 * - Authenticated non-admin -> redirects to `/`
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  await requireUser();

  // Fail closed until `profiles` schema & `is_admin()` RPC signature are verified
  // against the user's Supabase database (never trust client-provided roles).
  redirect("/");
}
