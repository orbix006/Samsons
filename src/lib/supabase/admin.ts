import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../../supabase/types/database.types";

/**
 * Server-only Supabase admin client using the Service Role key.
 *
 * SECURITY: Never import this module in Client Components or expose
 * `SUPABASE_SERVICE_ROLE_KEY` to the browser.
 */
if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/supabase/admin.ts must never be imported in browser code.",
  );
}

export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: createAdminClient() can only be called on the server.",
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.",
    );
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
