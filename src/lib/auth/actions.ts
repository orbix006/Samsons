"use server";

import { redirect } from "next/navigation";
import {
  loginSchema,
  signupSchema,
  type LoginFormValues,
  type SignupFormValues,
} from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/server";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresEmailConfirmation?: boolean;
}

const GENERIC_LOGIN_ERROR = "Incorrect email or password.";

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
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return { ok: false, error: GENERIC_LOGIN_ERROR };
    }

    return {
      ok: true,
      message: "Signed in successfully.",
    };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error:
          "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      };
    }

    return { ok: false, error: GENERIC_LOGIN_ERROR };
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
      return {
        ok: false,
        error: error.message || "Unable to create account. Please try again.",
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
        error:
          "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      };
    }

    return {
      ok: false,
      error: "Unable to create account right now. Please try again.",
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
      return { ok: false, error: error.message };
    }

    return { ok: true, message: "Signed out." };
  } catch (error) {
    if (isMissingEnvError(error)) {
      return {
        ok: false,
        error:
          "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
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
