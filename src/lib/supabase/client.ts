import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../../../supabase/types/database.types";

/**
 * Creates a Supabase client for Client Components (browser environment).
 * Uses only public `NEXT_PUBLIC_*` environment variables.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.",
    );
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
