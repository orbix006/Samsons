"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { CmsSectionKey } from "@/lib/cms/defaults";
import {
  adminClassSchema,
  adminContactSettingsSchema,
  adminEditorialContentSchema,
  adminGeneralSettingsSchema,
  adminLeadUpdateSchema,
  adminSocialLinkSchema,
  adminStudioItemSchema,
  adminTestimonialSchema,
  cmsAboutSchema,
  cmsClassesStudioSchema,
  cmsFooterSchema,
  cmsGalleryItemSchema,
  cmsHomepageSchema,
  cmsMediaAssetSchema,
  cmsStorySchema,
  type AdminClassInput,
  type AdminContactSettingsInput,
  type AdminEditorialContentInput,
  type AdminGeneralSettingsInput,
  type AdminLeadUpdateInput,
  type AdminSocialLinkInput,
  type AdminStudioItemInput,
  type AdminTestimonialInput,
  type CmsGalleryItemInput,
  type CmsMediaAssetInput,
} from "@/lib/schemas/admin";
import { getAuthorizedAdminClient } from "@/lib/supabase/admin-queries";
import { logServerError } from "@/lib/utils/logger";
import type { Database, Json } from "../../../supabase/types/database.types";

export interface AdminActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function formatActionError(error: unknown, fallback: string): string {
  logServerError("admin.action", error);
  return fallback;
}

function revalidatePublicAndAdmin(tags: string[], paths: string[]) {
  for (const tag of tags) {
    updateTag(tag);
  }
  for (const path of paths) {
    revalidatePath(path);
  }
}

function formatClassSchemaError(error: unknown, fallback: string): string {
  if (error && typeof error === "object") {
    const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
    const msg = "message" in error ? String((error as { message?: unknown }).message ?? "") : "";
    if (
      code === "42703" ||
      code === "PGRST204" ||
      msg.toLowerCase().includes("column")
    ) {
      return "Required class columns are missing in Supabase. Run migrations 003 and 005 in the Supabase SQL Editor.";
    }
    if (code === "23503") {
      return "This class is referenced by existing records and cannot be deleted. Unpublish it instead.";
    }
  }
  return formatActionError(error, fallback);
}

function extractClassMediaStoragePaths(
  urls: ReadonlyArray<string | null | undefined>,
): string[] {
  const marker = "/storage/v1/object/public/class-media/";
  const paths: string[] = [];
  for (const raw of urls) {
    if (!raw) continue;
    const idx = raw.indexOf(marker);
    if (idx >= 0) {
      const cleanPath = raw
        .slice(idx + marker.length)
        .split(/[?#]/)[0]
        ?.trim();
      if (cleanPath) {
        paths.push(decodeURIComponent(cleanPath));
      }
    }
  }
  return Array.from(new Set(paths));
}

type AuthorizedAdminClient = Awaited<
  ReturnType<typeof getAuthorizedAdminClient>
>["client"];

async function findDuplicateMusicClass(
  client: AuthorizedAdminClient,
  candidateName: string,
  excludeId?: string,
): Promise<boolean> {
  const normalizedTarget = candidateName.trim().toLowerCase();
  if (!normalizedTarget) return false;

  const { data } = await client.from("music_classes").select("id, name");
  if (!data) return false;

  return data.some(
    (row) =>
      row.id !== excludeId &&
      row.name.trim().toLowerCase() === normalizedTarget,
  );
}

async function removeUnreferencedClassMedia(
  client: AuthorizedAdminClient,
  candidateUrls: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const candidatePaths = extractClassMediaStoragePaths(candidateUrls);
  if (candidatePaths.length === 0) return;

  const { data: remainingClasses } = await client
    .from("music_classes")
    .select("images, instrument_image");

  const referencedPaths = new Set<string>();
  for (const row of remainingClasses ?? []) {
    const urls = [
      ...(Array.isArray(row.images) ? row.images : []),
      row.instrument_image,
    ];
    for (const p of extractClassMediaStoragePaths(urls)) {
      referencedPaths.add(p);
    }
  }

  const safeToRemove = candidatePaths.filter(
    (path) => !referencedPaths.has(path),
  );
  if (safeToRemove.length === 0) return;

  await client.storage.from("class-media").remove(safeToRemove);
}

/* -------------------------------------------------------------------------- */
/*                               Music Classes                                */
/* -------------------------------------------------------------------------- */

export async function createMusicClassAction(
  input: AdminClassInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminClassSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the class fields.",
    };
  }

  const isDuplicate = await findDuplicateMusicClass(client, parsed.data.name);
  if (isDuplicate) {
    return {
      ok: false,
      error: `A class titled "${parsed.data.name}" already exists. Edit the existing class instead of creating a duplicate.`,
    };
  }

  const nowIso = new Date().toISOString();
  const { error } = await client.from("music_classes").insert({
    name: parsed.data.name,
    short_description: parsed.data.short_description || null,
    description: parsed.data.description || null,
    instrument_name: parsed.data.instrument_name || null,
    instrument_description: parsed.data.instrument_description || null,
    instrument_image: parsed.data.instrument_image || null,
    instrument_info: parsed.data.instrument_info || null,
    category: parsed.data.category || null,
    instructor_name: parsed.data.instructor_name || null,
    duration: parsed.data.duration || null,
    schedule: parsed.data.schedule || null,
    pricing: parsed.data.pricing || null,
    enrollment_status: parsed.data.enrollment_status,
    images: parsed.data.images.length > 0 ? parsed.data.images : null,
    is_active: parsed.data.is_active,
    display_order: parsed.data.display_order,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return {
      ok: false,
      error: formatClassSchemaError(error, "Unable to create class."),
    };
  }

  revalidatePublicAndAdmin(["classes"], ["/", "/admin", "/admin/classes"]);
  return {
    ok: true,
    message: parsed.data.is_active
      ? `"${parsed.data.name}" published.`
      : `"${parsed.data.name}" saved as draft.`,
  };
}

export async function updateMusicClassAction(
  id: string,
  input: AdminClassInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) {
    return { ok: false, error: "Class ID is required." };
  }

  const parsed = adminClassSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the class fields.",
    };
  }

  const isDuplicate = await findDuplicateMusicClass(
    client,
    parsed.data.name,
    id,
  );
  if (isDuplicate) {
    return {
      ok: false,
      error: `Another class titled "${parsed.data.name}" already exists.`,
    };
  }

  const { data: previous } = await client
    .from("music_classes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client
    .from("music_classes")
    .update({
      name: parsed.data.name,
      short_description: parsed.data.short_description || null,
      description: parsed.data.description || null,
      instrument_name: parsed.data.instrument_name || null,
      instrument_description: parsed.data.instrument_description || null,
      instrument_image: parsed.data.instrument_image || null,
      instrument_info: parsed.data.instrument_info || null,
      category: parsed.data.category || null,
      instructor_name: parsed.data.instructor_name || null,
      duration: parsed.data.duration || null,
      schedule: parsed.data.schedule || null,
      pricing: parsed.data.pricing || null,
      enrollment_status: parsed.data.enrollment_status,
      images: parsed.data.images.length > 0 ? parsed.data.images : null,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatClassSchemaError(error, "Unable to update class."),
    };
  }

  // Safely delete replaced/removed storage objects if no other class uses them.
  if (previous) {
    const prevUrls = [
      ...(Array.isArray(previous.images) ? previous.images : []),
      previous.instrument_image,
    ];
    const nextUrlSet = new Set(
      [...parsed.data.images, parsed.data.instrument_image].filter(Boolean),
    );
    await removeUnreferencedClassMedia(
      client,
      prevUrls.filter((u) => u && !nextUrlSet.has(u)),
    );
  }

  revalidatePublicAndAdmin(["classes"], ["/", "/admin", "/admin/classes"]);
  return { ok: true, message: `"${parsed.data.name}" updated.` };
}

export async function toggleMusicClassActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Class ID is required." };

  const { error } = await client
    .from("music_classes")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update class status."),
    };
  }

  revalidatePublicAndAdmin(["classes"], ["/", "/admin", "/admin/classes"]);
  return {
    ok: true,
    message: isActive ? "Class published." : "Class moved to draft.",
  };
}

export async function deleteMusicClassAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Class ID is required." };

  const { data: existing } = await client
    .from("music_classes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("music_classes").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatClassSchemaError(error, "Unable to delete class."),
    };
  }

  if (existing) {
    await removeUnreferencedClassMedia(client, [
      ...(Array.isArray(existing.images) ? existing.images : []),
      existing.instrument_image,
    ]);
  }

  revalidatePublicAndAdmin(["classes"], ["/", "/admin", "/admin/classes"]);
  return {
    ok: true,
    message: existing?.name ? `"${existing.name}" removed.` : "Class removed.",
  };
}

/* -------------------------------------------------------------------------- */
/*                               Testimonials                                 */
/* -------------------------------------------------------------------------- */

async function removeUnreferencedTestimonialAvatar(
  client: AuthorizedAdminClient,
  candidateUrl: string | null | undefined,
): Promise<void> {
  const candidatePaths = extractClassMediaStoragePaths([candidateUrl]);
  if (candidatePaths.length === 0) return;

  const { data: remaining } = await client
    .from("testimonials")
    .select("avatar_url");

  const referencedPaths = new Set<string>();
  for (const row of remaining ?? []) {
    for (const path of extractClassMediaStoragePaths([row.avatar_url])) {
      referencedPaths.add(path);
    }
  }

  const safeToRemove = candidatePaths.filter(
    (path) => !referencedPaths.has(path),
  );
  if (safeToRemove.length === 0) return;

  await client.storage.from("class-media").remove(safeToRemove);
}

function formatTestimonialSchemaError(error: unknown, fallback: string): string {
  if (error && typeof error === "object") {
    const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
    const msg = "message" in error ? String((error as { message?: unknown }).message ?? "") : "";
    if (
      code === "42703" ||
      code === "PGRST204" ||
      msg.toLowerCase().includes("column")
    ) {
      return "Required testimonial columns (`relationship`, `avatar_url`) are missing. Run `supabase/migrations/006_testimonials_management.sql` in Supabase.";
    }
  }
  return formatActionError(error, fallback);
}

export async function createTestimonialAction(
  input: AdminTestimonialInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminTestimonialSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the testimonial fields.",
    };
  }

  const nowIso = new Date().toISOString();
  const { error } = await client.from("testimonials").insert({
    quote: parsed.data.quote,
    author_label: parsed.data.author_label,
    instrument: parsed.data.instrument,
    relationship: parsed.data.relationship || null,
    avatar_url: parsed.data.avatar_url || null,
    is_active: parsed.data.is_active,
    display_order: parsed.data.display_order,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return {
      ok: false,
      error: formatTestimonialSchemaError(
        error,
        "Unable to create testimonial.",
      ),
    };
  }

  revalidatePublicAndAdmin(
    ["testimonials"],
    ["/", "/admin", "/admin/testimonials"],
  );
  return {
    ok: true,
    message: parsed.data.is_active
      ? `Testimonial from "${parsed.data.author_label}" published.`
      : `Testimonial from "${parsed.data.author_label}" saved as draft.`,
  };
}

export async function updateTestimonialAction(
  id: string,
  input: AdminTestimonialInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Testimonial ID is required." };

  const parsed = adminTestimonialSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the testimonial fields.",
    };
  }

  const { data: previous } = await client
    .from("testimonials")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client
    .from("testimonials")
    .update({
      quote: parsed.data.quote,
      author_label: parsed.data.author_label,
      instrument: parsed.data.instrument,
      relationship: parsed.data.relationship || null,
      avatar_url: parsed.data.avatar_url || null,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatTestimonialSchemaError(
        error,
        "Unable to update testimonial.",
      ),
    };
  }

  // Clean up replaced/removed profile image in `class-media` storage cleanly
  if (
    previous?.avatar_url &&
    previous.avatar_url !== (parsed.data.avatar_url || null)
  ) {
    await removeUnreferencedTestimonialAvatar(client, previous.avatar_url);
  }

  revalidatePublicAndAdmin(
    ["testimonials"],
    ["/", "/admin", "/admin/testimonials"],
  );
  return {
    ok: true,
    message: `Testimonial from "${parsed.data.author_label}" updated.`,
  };
}

export async function toggleTestimonialActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Testimonial ID is required." };

  const { error } = await client
    .from("testimonials")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update visibility."),
    };
  }

  revalidatePublicAndAdmin(
    ["testimonials"],
    ["/", "/admin", "/admin/testimonials"],
  );
  return {
    ok: true,
    message: isActive ? "Testimonial published." : "Testimonial unpublished.",
  };
}

export async function deleteTestimonialAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Testimonial ID is required." };

  const { data: existing } = await client
    .from("testimonials")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("testimonials").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to delete testimonial."),
    };
  }

  if (existing?.avatar_url) {
    await removeUnreferencedTestimonialAvatar(client, existing.avatar_url);
  }

  revalidatePublicAndAdmin(
    ["testimonials"],
    ["/", "/admin", "/admin/testimonials"],
  );
  return {
    ok: true,
    message: existing?.author_label
      ? `Testimonial from "${existing.author_label}" deleted.`
      : "Testimonial deleted.",
  };
}

/* -------------------------------------------------------------------------- */
/*                                    Leads                                   */
/* -------------------------------------------------------------------------- */

export async function updateLeadAction(
  input: AdminLeadUpdateInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminLeadUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid lead update payload.",
    };
  }

  const patch: Database["public"]["Tables"]["leads"]["Update"] = {
    status: parsed.data.status,
    updated_at: new Date().toISOString(),
  };

  if (parsed.data.notes !== undefined) {
    patch.notes = parsed.data.notes.trim() ? parsed.data.notes.trim() : null;
  }
  if (parsed.data.name !== undefined) patch.name = parsed.data.name || null;
  if (parsed.data.phone !== undefined) patch.phone = parsed.data.phone || null;
  if (parsed.data.email !== undefined) patch.email = parsed.data.email;
  if (parsed.data.instrument !== undefined) {
    patch.instrument = parsed.data.instrument || null;
  }
  if (parsed.data.preferred !== undefined) patch.preferred = parsed.data.preferred;
  if (parsed.data.location !== undefined) {
    patch.location = parsed.data.location || null;
  }
  if (parsed.data.event_type !== undefined) {
    patch.event_type = parsed.data.event_type.trim() || null;
  }
  if (parsed.data.event_name !== undefined) {
    patch.event_name = parsed.data.event_name.trim() || null;
  }
  if (parsed.data.event_date !== undefined) {
    patch.event_date = parsed.data.event_date.trim() || null;
  }
  if (parsed.data.message !== undefined) {
    patch.message = parsed.data.message.trim() ? parsed.data.message.trim() : null;
  }

  const { error } = await client
    .from("leads")
    .update(patch)
    .eq("id", parsed.data.id);

  if (error) {
    if (error.code === "23514") {
      return {
        ok: false,
        error:
          "Your `leads` status check constraint needs migration `007_leads_7_statuses_and_edit.sql` to support all 7 statuses.",
      };
    }
    return { ok: false, error: formatActionError(error, "Unable to update lead.") };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  return { ok: true, message: "Lead updated." };
}

export async function deleteLeadAction(id: string): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Lead ID is required." };

  const { error } = await client.from("leads").delete().eq("id", id);

  if (error) {
    return { ok: false, error: formatActionError(error, "Unable to delete lead.") };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  return { ok: true, message: "Lead removed." };
}

/* -------------------------------------------------------------------------- */
/*                         Studio Spaces & Site Content                       */
/* -------------------------------------------------------------------------- */

export async function createStudioItemAction(
  input: AdminStudioItemInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminStudioItemSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check event details.",
    };
  }

  const normalizedImages = parsed.data.images;
  const resolvedThumb =
    parsed.data.thumbnail_url || normalizedImages[0] || null;
  const nowIso = new Date().toISOString();

  const { error } = await client.from("studio_items").insert({
    header: parsed.data.header,
    subheading: parsed.data.subheading || null,
    description: parsed.data.description || null,
    link: parsed.data.link || null,
    thumbnail_url: resolvedThumb,
    bullet_points: parsed.data.bullet_points,
    images: normalizedImages,
    videos: parsed.data.videos,
    is_active: parsed.data.is_active,
    display_order: parsed.data.display_order,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return {
      ok: false,
      error: formatActionError(
        error,
        "Unable to save event. If adding bullet points or media arrays fails, run supabase/migrations/014_portfolio_performance_and_events.sql.",
      ),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/events", "/admin", "/admin/class-management", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: `"${parsed.data.header}" added to Events.` };
}

export async function updateStudioItemAction(
  id: string,
  input: AdminStudioItemInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Event ID is required." };

  const parsed = adminStudioItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check event details.",
    };
  }

  const { data: previous } = await client
    .from("studio_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const normalizedImages = parsed.data.images;
  const resolvedThumb =
    parsed.data.thumbnail_url || normalizedImages[0] || null;

  const { error } = await client
    .from("studio_items")
    .update({
      header: parsed.data.header,
      subheading: parsed.data.subheading || null,
      description: parsed.data.description || null,
      link: parsed.data.link || null,
      thumbnail_url: resolvedThumb,
      bullet_points: parsed.data.bullet_points,
      images: normalizedImages,
      videos: parsed.data.videos,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(
        error,
        "Unable to update event. If updating bullet points or media arrays fails, run supabase/migrations/014_portfolio_performance_and_events.sql.",
      ),
    };
  }

  if (previous) {
    const prevUrls = new Set<string>([
      ...(previous.thumbnail_url ? [previous.thumbnail_url] : []),
      ...(Array.isArray(previous.images) ? previous.images : []),
      ...(Array.isArray(previous.videos) ? previous.videos : []),
    ]);
    const nextUrls = new Set<string>([
      ...(resolvedThumb ? [resolvedThumb] : []),
      ...normalizedImages,
      ...parsed.data.videos,
    ]);
    const removedUrls = [...prevUrls].filter((url) => !nextUrls.has(url));
    await cleanupUnusedStorageUrls(client, removedUrls);
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/events", "/admin", "/admin/class-management", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: `"${parsed.data.header}" updated.` };
}

export async function toggleStudioItemActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Event ID is required." };

  const { error } = await client
    .from("studio_items")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update event visibility."),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/events", "/admin", "/admin/class-management", "/admin/content", "/admin/studio"],
  );
  return {
    ok: true,
    message: isActive ? "Event published." : "Event hidden from public view.",
  };
}

export async function deleteStudioItemAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Event ID is required." };

  const { data: existing } = await client
    .from("studio_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("studio_items").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to delete event."),
    };
  }

  if (existing) {
    await cleanupUnusedStorageUrls(client, [
      ...(existing.thumbnail_url ? [existing.thumbnail_url] : []),
      ...(Array.isArray(existing.images) ? existing.images : []),
      ...(Array.isArray(existing.videos) ? existing.videos : []),
    ]);
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/events", "/admin", "/admin/class-management", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: "Event removed." };
}

export async function saveEditorialContentAction(
  input: AdminEditorialContentInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminEditorialContentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review content fields.",
    };
  }

  const { error } = await client.from("site_content").upsert(
    {
      section_key: "editorial_home",
      title: "Homepage Editorial & Story Timeline",
      content: parsed.data as unknown as Json,
      is_published: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "section_key" },
  );

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save website content."),
    };
  }

  revalidatePublicAndAdmin(["site-content"], ["/", "/admin", "/admin/content"]);
  return { ok: true, message: "Website content saved." };
}

/* -------------------------------------------------------------------------- */
/*                      Contact Information & Settings                        */
/* -------------------------------------------------------------------------- */

export async function saveContactSettingsAction(
  input: AdminContactSettingsInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminContactSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please review contact information.",
    };
  }

  const nowIso = new Date().toISOString();
  const basePayload: Database["public"]["Tables"]["site_settings"]["Insert"] = {
    id: "default",
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    address: parsed.data.address || null,
    whatsapp_number: parsed.data.whatsapp_number || null,
    whatsapp_greeting: parsed.data.whatsapp_greeting || null,
    instagram_url: parsed.data.instagram_url || null,
    maps_url: parsed.data.maps_url || null,
    updated_at: nowIso,
  };

  const extendedPayload: Database["public"]["Tables"]["site_settings"]["Insert"] = {
    ...basePayload,
    alt_phone: parsed.data.alt_phone || null,
    operating_hours: parsed.data.operating_hours || null,
  };

  let { error } = await client
    .from("site_settings")
    .upsert(extendedPayload, { onConflict: "id" });

  // Graceful error guidance if migration 010 (`alt_phone`, `operating_hours`) hasn't been applied yet
  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      error.message.toLowerCase().includes("column"))
  ) {
    if (parsed.data.alt_phone || parsed.data.operating_hours) {
      return {
        ok: false,
        error:
          "Missing columns `alt_phone` / `operating_hours` in `site_settings`. Run `supabase/migrations/010_contact_alt_phone_hours.sql` in Supabase SQL Editor first.",
      };
    }
    ({ error } = await client
      .from("site_settings")
      .upsert(basePayload, { onConflict: "id" }));
  }

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save contact information."),
    };
  }

  if (parsed.data.branches && parsed.data.branches.length > 0) {
    const { error: branchError } = await client.from("site_content").upsert(
      {
        section_key: "branch_locations",
        title: "Branch Locations",
        content: {
          branches: parsed.data.branches,
        } as unknown as Database["public"]["Tables"]["site_content"]["Insert"]["content"],
        is_published: true,
        updated_at: nowIso,
      },
      { onConflict: "section_key" },
    );

    if (branchError) {
      return {
        ok: false,
        error: formatActionError(
          branchError,
          "Contact numbers saved, but unable to save branch locations.",
        ),
      };
    }
  }

  revalidatePublicAndAdmin(
    ["site-settings", "site-content", "social-links"],
    ["/", "/admin", "/admin/contact", "/privacy", "/terms"],
  );
  return { ok: true, message: "Contact information saved." };
}

export async function saveGeneralSettingsAction(
  input: AdminGeneralSettingsInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminGeneralSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review general settings.",
    };
  }

  const nowIso = new Date().toISOString();
  const basePayload: Database["public"]["Tables"]["site_settings"]["Insert"] = {
    id: "default",
    academy_name: parsed.data.academy_name,
    short_name: parsed.data.short_name,
    site_description: parsed.data.site_description,
    enquiry_popup_enabled: parsed.data.enquiry_popup_enabled,
    updated_at: nowIso,
  };

  const extendedPayload: Database["public"]["Tables"]["site_settings"]["Insert"] =
  {
    ...basePayload,
    logo_url: parsed.data.logo_url?.trim() || null,
  };

  let { error } = await client
    .from("site_settings")
    .upsert(extendedPayload, { onConflict: "id" });

  if (
    error &&
    (error.code === "42703" ||
      error.code === "PGRST204" ||
      error.message.toLowerCase().includes("logo_url"))
  ) {
    if (parsed.data.logo_url?.trim()) {
      return {
        ok: false,
        error:
          "Missing column `logo_url` in `site_settings`. Run `supabase/migrations/011_admin_profile_avatar_and_logo.sql` first.",
      };
    }
    ({ error } = await client
      .from("site_settings")
      .upsert(basePayload, { onConflict: "id" }));
  }

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save academy settings."),
    };
  }

  revalidatePublicAndAdmin(
    ["site-settings"],
    ["/", "/admin", "/admin/settings", "/privacy", "/terms"],
  );
  return { ok: true, message: "Academy settings saved." };
}

/* -------------------------------------------------------------------------- */
/*                           Social Media Management                          */
/* -------------------------------------------------------------------------- */

export async function createSocialLinkAction(
  input: AdminSocialLinkInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = adminSocialLinkSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the social link fields.",
    };
  }

  const nowIso = new Date().toISOString();
  const { error } = await client.from("social_links").insert({
    platform: parsed.data.platform,
    label: parsed.data.label,
    handle: parsed.data.handle || null,
    url: parsed.data.url,
    is_active: parsed.data.is_active,
    display_order: parsed.data.display_order,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to add social media link."),
    };
  }

  revalidatePublicAndAdmin(
    ["social-links", "site-settings"],
    ["/", "/privacy", "/terms", "/admin", "/admin/social"],
  );
  return { ok: true, message: `"${parsed.data.label}" added.` };
}

export async function updateSocialLinkAction(
  id: string,
  input: AdminSocialLinkInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Social link ID is required." };

  const parsed = adminSocialLinkSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the social link fields.",
    };
  }

  const { error } = await client
    .from("social_links")
    .update({
      platform: parsed.data.platform,
      label: parsed.data.label,
      handle: parsed.data.handle || null,
      url: parsed.data.url,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update social link."),
    };
  }

  revalidatePublicAndAdmin(
    ["social-links", "site-settings"],
    ["/", "/privacy", "/terms", "/admin", "/admin/social"],
  );
  return { ok: true, message: `"${parsed.data.label}" updated.` };
}

export async function toggleSocialLinkActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Social link ID is required." };

  const { error } = await client
    .from("social_links")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update social link status."),
    };
  }

  revalidatePublicAndAdmin(
    ["social-links", "site-settings"],
    ["/", "/privacy", "/terms", "/admin", "/admin/social"],
  );
  return {
    ok: true,
    message: isActive ? "Social channel published." : "Social channel hidden.",
  };
}

export async function deleteSocialLinkAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Social link ID is required." };

  const { error } = await client.from("social_links").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to remove social link."),
    };
  }

  revalidatePublicAndAdmin(
    ["social-links", "site-settings"],
    ["/", "/privacy", "/terms", "/admin", "/admin/social"],
  );
  return { ok: true, message: "Social channel removed." };
}

export async function reorderSocialLinksAction(
  orderedIds: string[],
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!orderedIds.length) {
    return { ok: false, error: "No social links to reorder." };
  }

  const nowIso = new Date().toISOString();
  const updates = await Promise.all(
    orderedIds.map((id, index) =>
      client
        .from("social_links")
        .update({ display_order: index, updated_at: nowIso })
        .eq("id", id),
    ),
  );

  const firstError = updates.find((u) => u.error)?.error;
  if (firstError) {
    return {
      ok: false,
      error: formatActionError(firstError, "Unable to save social link order."),
    };
  }

  revalidatePublicAndAdmin(
    ["social-links", "site-settings"],
    ["/", "/privacy", "/terms", "/admin", "/admin/social"],
  );
  return { ok: true, message: "Social channel order updated." };
}

/* -------------------------------------------------------------------------- */
/*                    Website CMS Categories & Publishing                     */
/* -------------------------------------------------------------------------- */

const CMS_SECTION_TITLES: Record<CmsSectionKey, string> = {
  homepage: "Homepage Hero Content",
  about_us: "About Us Content",
  our_story: "Our Story Timeline",
  classes_studio: "Classes & Studio Editorial",
  footer: "Footer Content & Links",
};

function validateCmsSectionPayload(sectionKey: CmsSectionKey, content: unknown) {
  switch (sectionKey) {
    case "homepage":
      return cmsHomepageSchema.safeParse(content);
    case "about_us":
      return cmsAboutSchema.safeParse(content);
    case "our_story":
      return cmsStorySchema.safeParse(content);
    case "classes_studio":
      return cmsClassesStudioSchema.safeParse(content);
    case "footer":
      return cmsFooterSchema.safeParse(content);
  }
}

export async function saveCmsSectionAction(
  sectionKey: CmsSectionKey,
  content: unknown,
  isPublished: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = validateCmsSectionPayload(sectionKey, content);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please review the section fields.",
    };
  }

  const { error } = await client.from("site_content").upsert(
    {
      section_key: sectionKey,
      title: CMS_SECTION_TITLES[sectionKey],
      content: parsed.data as unknown as Json,
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "section_key" },
  );

  if (error) {
    return {
      ok: false,
      error: formatActionError(
        error,
        `Unable to save ${CMS_SECTION_TITLES[sectionKey]}.`,
      ),
    };
  }

  revalidatePublicAndAdmin(["site-content"], ["/", "/admin", "/admin/content"]);
  return {
    ok: true,
    message: isPublished
      ? `${CMS_SECTION_TITLES[sectionKey]} published live.`
      : `${CMS_SECTION_TITLES[sectionKey]} saved as draft.`,
  };
}

export async function setCmsSectionPublishAction(
  sectionKey: CmsSectionKey,
  isPublished: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();

  const { data: existing } = await client
    .from("site_content")
    .select("id")
    .eq("section_key", sectionKey)
    .maybeSingle();

  if (!existing) {
    return {
      ok: false,
      error: "Save draft or content changes first before toggling publication.",
    };
  }

  const { error } = await client
    .from("site_content")
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("section_key", sectionKey);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to change publication status."),
    };
  }

  revalidatePublicAndAdmin(["site-content"], ["/", "/admin", "/admin/content"]);
  return {
    ok: true,
    message: isPublished
      ? `${CMS_SECTION_TITLES[sectionKey]} published.`
      : `${CMS_SECTION_TITLES[sectionKey]} unpublished (moved to draft).`,
  };
}

/* -------------------------------------------------------------------------- */
/*                           Centralized Media Library                        */
/* -------------------------------------------------------------------------- */

function parseStorageLocation(
  url: string,
): { bucket: "class-media" | "cms-media"; path: string } | null {
  for (const bucket of ["cms-media", "class-media"] as const) {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = url.indexOf(marker);
    if (idx >= 0) {
      const cleanPath = url
        .slice(idx + marker.length)
        .split(/[?#]/)[0]
        ?.trim();
      if (cleanPath) {
        return { bucket, path: decodeURIComponent(cleanPath) };
      }
    }
  }
  return null;
}

async function cleanupUnusedStorageUrls(
  client: Awaited<ReturnType<typeof getAuthorizedAdminClient>>["client"],
  candidateUrls: string[],
) {
  const uniqueUrls = Array.from(
    new Set(candidateUrls.map((u) => u.trim()).filter(Boolean)),
  );
  if (uniqueUrls.length === 0) return;

  const [mediaRes, galleryRes, studioRes] = await Promise.all([
    client.from("media_library").select("file_url"),
    client.from("gallery_items").select("media_url, thumbnail_url"),
    client.from("studio_items").select("thumbnail_url, images, videos"),
  ]);

  const activeUrls = new Set<string>();
  for (const row of mediaRes.data ?? []) {
    if (row.file_url) activeUrls.add(row.file_url);
  }
  for (const row of galleryRes.data ?? []) {
    if (row.media_url) activeUrls.add(row.media_url);
    if (row.thumbnail_url) activeUrls.add(row.thumbnail_url);
  }
  for (const row of studioRes.data ?? []) {
    if (row.thumbnail_url) activeUrls.add(row.thumbnail_url);
    for (const img of row.images ?? []) {
      if (img) activeUrls.add(img);
    }
    for (const vid of row.videos ?? []) {
      if (vid) activeUrls.add(vid);
    }
  }

  for (const url of uniqueUrls) {
    if (activeUrls.has(url)) continue;
    const loc = parseStorageLocation(url);
    if (loc) {
      await client.storage.from(loc.bucket).remove([loc.path]);
    }
  }
}

export async function createMediaAssetAction(
  input: CmsMediaAssetInput,
): Promise<AdminActionResult<{ id: string }>> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = cmsMediaAssetSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review media details.",
    };
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from("media_library")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description || null,
      alt_text: parsed.data.alt_text || null,
      file_url: parsed.data.file_url,
      storage_bucket: parsed.data.storage_bucket,
      storage_path: parsed.data.storage_path || null,
      media_type: parsed.data.media_type,
      section_tag: parsed.data.section_tag,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("id")
    .single();

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save asset to Media Library."),
    };
  }

  revalidatePath("/admin/content");
  return {
    ok: true,
    message: `"${parsed.data.title}" added to Media Library.`,
    data: data ? { id: data.id } : undefined,
  };
}

export async function updateMediaAssetAction(
  id: string,
  input: CmsMediaAssetInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Media ID is required." };

  const parsed = cmsMediaAssetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please review media details.",
    };
  }

  const { data: previous } = await client
    .from("media_library")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client
    .from("media_library")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      alt_text: parsed.data.alt_text || null,
      file_url: parsed.data.file_url,
      storage_bucket: parsed.data.storage_bucket,
      storage_path: parsed.data.storage_path || null,
      media_type: parsed.data.media_type,
      section_tag: parsed.data.section_tag,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update media asset."),
    };
  }

  // Safely clean up replaced file if no other library or gallery record uses it
  if (previous?.file_url && previous.file_url !== parsed.data.file_url) {
    const loc = parseStorageLocation(previous.file_url);
    if (loc) {
      await client.storage.from(loc.bucket).remove([loc.path]);
    }
  }

  revalidatePath("/admin/content");
  return { ok: true, message: `"${parsed.data.title}" updated.` };
}

export async function deleteMediaAssetAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Media ID is required." };

  const { data: existing } = await client
    .from("media_library")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("media_library").delete().eq("id", id);
  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to delete media asset."),
    };
  }

  if (existing?.file_url) {
    const loc = parseStorageLocation(existing.file_url);
    if (loc) {
      await client.storage.from(loc.bucket).remove([loc.path]);
    }
  }

  revalidatePath("/admin/content");
  return {
    ok: true,
    message: existing?.title ? `"${existing.title}" removed.` : "Asset removed.",
  };
}

/* -------------------------------------------------------------------------- */
/*                         Gallery & Video Management                         */
/* -------------------------------------------------------------------------- */

export async function createGalleryItemAction(
  input: CmsGalleryItemInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  const parsed = cmsGalleryItemSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check performance fields.",
    };
  }

  const nowIso = new Date().toISOString();
  const { error } = await client.from("gallery_items").insert({
    title: parsed.data.title,
    subheading: parsed.data.subheading || null,
    description: parsed.data.description || null,
    media_type: parsed.data.media_type,
    media_url: parsed.data.media_url,
    thumbnail_url: parsed.data.thumbnail_url || null,
    category: parsed.data.category || null,
    is_published: parsed.data.is_published,
    display_order: parsed.data.display_order,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return {
      ok: false,
      error: formatActionError(
        error,
        "Unable to add performance entry. If subheading fails, run supabase/migrations/014_portfolio_performance_and_events.sql.",
      ),
    };
  }

  revalidatePublicAndAdmin(
    ["gallery"],
    ["/", "/classes", "/admin", "/admin/class-management", "/admin/content"],
  );
  return {
    ok: true,
    message: parsed.data.is_published
      ? `"${parsed.data.title}" published.`
      : `"${parsed.data.title}" saved as draft.`,
  };
}

export async function updateGalleryItemAction(
  id: string,
  input: CmsGalleryItemInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Performance ID is required." };

  const parsed = cmsGalleryItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check performance fields.",
    };
  }

  const { data: previous } = await client
    .from("gallery_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client
    .from("gallery_items")
    .update({
      title: parsed.data.title,
      subheading: parsed.data.subheading || null,
      description: parsed.data.description || null,
      media_type: parsed.data.media_type,
      media_url: parsed.data.media_url,
      thumbnail_url: parsed.data.thumbnail_url || null,
      category: parsed.data.category || null,
      is_published: parsed.data.is_published,
      display_order: parsed.data.display_order,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update performance entry."),
    };
  }

  if (previous) {
    const stale: string[] = [];
    if (previous.media_url && previous.media_url !== parsed.data.media_url) {
      stale.push(previous.media_url);
    }
    if (
      previous.thumbnail_url &&
      previous.thumbnail_url !== (parsed.data.thumbnail_url || null)
    ) {
      stale.push(previous.thumbnail_url);
    }
    await cleanupUnusedStorageUrls(client, stale);
  }

  revalidatePublicAndAdmin(
    ["gallery"],
    ["/", "/classes", "/admin", "/admin/class-management", "/admin/content"],
  );
  return { ok: true, message: `"${parsed.data.title}" updated.` };
}

export async function toggleGalleryItemPublishAction(
  id: string,
  isPublished: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Performance ID is required." };

  const { error } = await client
    .from("gallery_items")
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update visibility."),
    };
  }

  revalidatePublicAndAdmin(
    ["gallery"],
    ["/", "/classes", "/admin", "/admin/class-management", "/admin/content"],
  );
  return {
    ok: true,
    message: isPublished
      ? "Performance published."
      : "Performance moved to draft.",
  };
}

export async function reorderGalleryItemsAction(
  orderedIds: string[],
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!orderedIds.length) {
    return { ok: false, error: "No items to reorder." };
  }

  const nowIso = new Date().toISOString();
  const updates = await Promise.all(
    orderedIds.map((id, index) =>
      client
        .from("gallery_items")
        .update({ display_order: index, updated_at: nowIso })
        .eq("id", id),
    ),
  );

  const firstError = updates.find((u) => u.error)?.error;
  if (firstError) {
    return {
      ok: false,
      error: formatActionError(firstError, "Unable to save display order."),
    };
  }

  revalidatePublicAndAdmin(
    ["gallery"],
    ["/", "/classes", "/admin", "/admin/class-management", "/admin/content"],
  );
  return { ok: true, message: "Display order updated." };
}

export async function deleteGalleryItemAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Performance ID is required." };

  const { data: existing } = await client
    .from("gallery_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("gallery_items").delete().eq("id", id);
  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to delete performance entry."),
    };
  }

  if (existing) {
    await cleanupUnusedStorageUrls(client, [
      ...(existing.media_url ? [existing.media_url] : []),
      ...(existing.thumbnail_url ? [existing.thumbnail_url] : []),
    ]);
  }

  revalidatePublicAndAdmin(
    ["gallery"],
    ["/", "/classes", "/admin", "/admin/class-management", "/admin/content"],
  );
  return { ok: true, message: "Performance removed." };
}
