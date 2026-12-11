import { requireAdmin } from "@/lib/auth/helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logServerError } from "@/lib/utils/logger";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/supabase/storage.ts must only be imported on the server.",
  );
}

/**
 * Generates a short-lived signed URL for files stored inside the private
 * `private-media` bucket after verifying administrator privileges.
 */
export async function createPrivateSignedUrl(
  objectPath: string,
  expiresInSeconds = 300,
): Promise<string | null> {
  await requireAdmin();

  const cleanPath = objectPath.trim().replace(/^\/+/, "");
  if (!cleanPath || cleanPath.includes("..")) {
    return null;
  }

  try {
    const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
    const client = hasServiceRole ? createAdminClient() : await createClient();

    const { data, error } = await client.storage
      .from("private-media")
      .createSignedUrl(cleanPath, Math.min(Math.max(expiresInSeconds, 60), 900));

    if (error || !data?.signedUrl) {
      logServerError("storage.signed_url", error, { cleanPath });
      return null;
    }

    return data.signedUrl;
  } catch (err) {
    logServerError("storage.signed_url_exception", err);
    return null;
  }
}
