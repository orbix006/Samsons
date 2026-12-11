"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, resolveVerifiedUserRole } from "@/lib/auth/helpers";
import {
  adminChangePasswordSchema,
  adminProfileSchema,
  type AdminChangePasswordInput,
  type AdminProfileInput,
} from "@/lib/schemas/admin";
import {
  loginSchema,
  signupSchema,
  type LoginFormValues,
  type SignupFormValues,
} from "@/lib/schemas/auth";
import {
  checkAuthRateLimit,
  extractTrustedClientIp,
} from "@/lib/services/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { siteConfig } from "@/lib/config/site";
import { logSecurityEvent, logServerError } from "@/lib/utils/logger";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresEmailConfirmation?: boolean;
  isAdmin?: boolean;
}

const GENERIC_LOGIN_ERROR =
  "Unable to complete sign-in. Please check your credentials and try again.";

function isMissingEnvError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("NEXT_PUBLIC_SUPABASE_URL")
  );
}

/**
 * Authenticates an existing user via Supabase Auth (email + password).
 */
export async function signInAction(
  values: LoginFormValues,
): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? GENERIC_LOGIN_ERROR,
    };
  }

  try {
    const reqHeaders = await headers();
    const clientIp = extractTrustedClientIp(reqHeaders);
    const rateCheck = await checkAuthRateLimit(
      `${clientIp}:${parsed.data.email}`,
    );
    if (!rateCheck.allowed) {
      logSecurityEvent("auth.login_rate_limited", { clientIp });
      return {
        ok: false,
        error:
          rateCheck.error ??
          "Too many sign-in attempts. Please wait 15 minutes and try again.",
      };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      logSecurityEvent("auth.login_failed", { clientIp });
      return { ok: false, error: GENERIC_LOGIN_ERROR };
    }

    const { role } = await resolveVerifiedUserRole(data.user);

    return {
      ok: true,
      isAdmin: role === "admin",
      message: "Signed in successfully.",
    };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error:
          "Authentication service is unavailable right now. Please contact support.",
      };
    }

    logServerError("auth.signIn", error);
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }
}

const resetEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.");

/**
 * Initiates a Supabase Auth password recovery email without enumerating accounts.
 */
export async function requestPasswordResetAction(
  email: string,
): Promise<AuthActionResult> {
  const parsed = resetEmailSchema.safeParse(email);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please enter a valid email address.",
    };
  }

  try {
    const reqHeaders = await headers();
    const clientIp = extractTrustedClientIp(reqHeaders);
    const rateCheck = await checkAuthRateLimit(`reset:${clientIp}:${parsed.data}`);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error:
          "Too many password reset requests. Please wait 15 minutes and try again.",
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${siteConfig.url}/auth`,
    });

    if (error) {
      logServerError("auth.resetPassword", error);
    }

    return {
      ok: true,
      message:
        "If an account exists for that email address, a password reset link has been sent.",
    };
  } catch (error) {
    logServerError("auth.resetPasswordException", error);
    return {
      ok: false,
      error: "Unable to request a password reset right now. Please try again later.",
    };
  }
}

/**
 * Registers a new account via Supabase Auth (name, email, password).
 */
export async function signUpAction(
  values: SignupFormValues,
): Promise<AuthActionResult> {
  const parsed = signupSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check your registration details.",
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          name: parsed.data.name,
          full_name: parsed.data.name,
        },
      },
    });

    if (error) {
      logServerError("auth.signUp", error);
      return {
        ok: false,
        error: "Unable to create your account right now. Please verify your details and try again.",
      };
    }

    const requiresEmailConfirmation = !data.session;

    return {
      ok: true,
      requiresEmailConfirmation,
      message: requiresEmailConfirmation
        ? "Account created. Please check your email to confirm your address."
        : "Account created successfully. Welcome to the academy.",
    };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error: "Something went wrong. Please try again later.",
      };
    }

    return {
      ok: false,
      error: "Something went wrong. Please try again later.",
    };
  }
}

/**
 * Signs out the active user session.
 */
export async function signOutAction(): Promise<AuthActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      logServerError("auth.signOut", error);
      return { ok: false, error: "Unable to sign out right now. Please try again." };
    }

    return { ok: true, message: "Signed out." };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error: "Something went wrong. Please try again later.",
      };
    }

    return { ok: false, error: "Unable to sign out." };
  }
}

/**
 * Form-compatible server action that clears the Supabase session and
 * redirects to the homepage.
 */
export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore missing-env errors during redirect cleanup.
  }

  redirect("/");
}

/**
 * Clears the administrator session and returns to the public website.
 */
export async function adminLogoutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore missing-env errors during redirect cleanup.
  }

  redirect("/");
}

/**
 * Updates the verified administrator's display name, profile photo, and email.
 */
export async function updateAdminProfileAction(
  input: AdminProfileInput,
): Promise<AuthActionResult> {
  const admin = await requireAdmin();
  const parsed = adminProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your profile fields.",
    };
  }

  try {
    const supabase = await createClient();
    const avatarUrl = parsed.data.avatar_url?.trim() || null;
    const emailChanged =
      Boolean(admin.email) &&
      parsed.data.email.toLowerCase() !== admin.email?.toLowerCase();

    const { error: authUpdateError } = await supabase.auth.updateUser({
      ...(emailChanged ? { email: parsed.data.email } : {}),
      data: {
        name: parsed.data.full_name,
        full_name: parsed.data.full_name,
        avatar_url: avatarUrl,
      },
    });

    if (authUpdateError) {
      logServerError("auth.updateAdminProfile", authUpdateError);
      return {
        ok: false,
        error: "Unable to update administrator account details right now.",
      };
    }

    const nowIso = new Date().toISOString();
    let { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.full_name,
        email: emailChanged ? admin.email : parsed.data.email,
        avatar_url: avatarUrl,
        updated_at: nowIso,
      })
      .eq("id", admin.id);

    if (
      profileError &&
      (profileError.code === "42703" ||
        profileError.code === "PGRST204" ||
        profileError.message.toLowerCase().includes("avatar_url"))
    ) {
      ({ error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.full_name,
          email: emailChanged ? admin.email : parsed.data.email,
          updated_at: nowIso,
        })
        .eq("id", admin.id));
    }

    if (profileError) {
      logServerError("auth.updateAdminProfileDb", profileError);
      return {
        ok: false,
        error: "Unable to save profile changes right now. Please try again.",
      };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/settings");

    return {
      ok: true,
      message: emailChanged
        ? "Profile saved. Check your new inbox to confirm the email address change."
        : "Administrator profile updated.",
    };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error: "Supabase is not configured in .env.local yet.",
      };
    }
    return { ok: false, error: "Unable to update administrator profile." };
  }
}

/**
 * Verifies the administrator's current password and updates it using Supabase Auth.
 */
export async function changeAdminPasswordAction(
  input: AdminChangePasswordInput,
): Promise<AuthActionResult> {
  const admin = await requireAdmin();
  const parsed = adminChangePasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please verify password requirements.",
    };
  }

  if (!admin.email) {
    return {
      ok: false,
      error: "Current administrator email is unavailable for password verification.",
    };
  }

  try {
    const supabase = await createClient();

    // Verify existing password before permitting credential rotation
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: admin.email,
      password: parsed.data.current_password,
    });

    if (verifyError) {
      return {
        ok: false,
        error: "Current password is incorrect.",
      };
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.new_password,
    });

    if (updateError) {
      logServerError("auth.changeAdminPassword", updateError);
      return { ok: false, error: "Unable to update password right now. Please try again." };
    }

    return {
      ok: true,
      message: "Password updated securely via Supabase Auth.",
    };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error: "Supabase is not configured in .env.local yet.",
      };
    }
    return { ok: false, error: "Unable to update password right now." };
  }
}

/**
 * Signs out all other browser/device sessions for the current administrator.
 */
export async function revokeOtherSessionsAction(): Promise<AuthActionResult> {
  await requireAdmin();
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) {
      logServerError("auth.revokeOtherSessions", error);
      return {
        ok: false,
        error: "Unable to sign out other sessions right now.",
      };
    }
    return {
      ok: true,
      message: "All other active administrator sessions have been signed out.",
    };
  } catch {
    return { ok: false, error: "Unable to revoke other sessions." };
  }
}

/**
 * Signs out all sessions globally (including current session) and redirects to login.
 */
export async function signOutAllSessionsAction(): Promise<void> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "global" });
  } catch {
    // Redirect fail-closed regardless.
  }

  redirect("/");
}
