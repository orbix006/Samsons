"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  adminClassSchema,
  adminContactSettingsSchema,
  adminEditorialContentSchema,
  adminGeneralSettingsSchema,
  adminLeadUpdateSchema,
  adminStudioItemSchema,
  adminTestimonialSchema,
  type AdminClassInput,
  type AdminContactSettingsInput,
  type AdminEditorialContentInput,
  type AdminGeneralSettingsInput,
  type AdminLeadUpdateInput,
  type AdminStudioItemInput,
  type AdminTestimonialInput,
} from "@/lib/schemas/admin";
import { getAuthorizedAdminClient } from "@/lib/supabase/admin-queries";
import type { Database, Json } from "../../../supabase/types/database.types";

export interface AdminActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function formatActionError(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error) {
    const msg = String((error as { message: unknown }).message ?? "").trim();
    if (msg) return msg;
  }
  return fallback;
}

function revalidatePublicAndAdmin(tags: string[], paths: string[]) {
  for (const tag of tags) {
    revalidateTag(tag, "max");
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
      paths.push(raw.slice(idx + marker.length));
    }
  }
  return paths;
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

  // Remove replaced/discarded `class-media` storage files cleanly (best-effort)
  if (previous) {
    const prevUrls = [
      ...(Array.isArray(previous.images) ? previous.images : []),
      previous.instrument_image,
    ];
    const nextUrlSet = new Set(
      [...parsed.data.images, parsed.data.instrument_image].filter(Boolean),
    );
    const obsoletePaths = extractClassMediaStoragePaths(
      prevUrls.filter((u) => u && !nextUrlSet.has(u)),
    );
    if (obsoletePaths.length > 0) {
      await client.storage
        .from("class-media")
        .remove(obsoletePaths)
        .catch(() => undefined);
    }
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
    const storagePaths = extractClassMediaStoragePaths([
      ...(Array.isArray(existing.images) ? existing.images : []),
      existing.instrument_image,
    ]);
    if (storagePaths.length > 0) {
      await client.storage
        .from("class-media")
        .remove(storagePaths)
        .catch(() => undefined);
    }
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
    const obsolete = extractClassMediaStoragePaths([previous.avatar_url]);
    if (obsolete.length > 0) {
      await client.storage.from("class-media").remove(obsolete).catch(() => undefined);
    }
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
    const storagePaths = extractClassMediaStoragePaths([existing.avatar_url]);
    if (storagePaths.length > 0) {
      await client.storage
        .from("class-media")
        .remove(storagePaths)
        .catch(() => undefined);
    }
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
  if (parsed.data.name !== undefined) patch.name = parsed.data.name;
  if (parsed.data.phone !== undefined) patch.phone = parsed.data.phone;
  if (parsed.data.email !== undefined) patch.email = parsed.data.email;
  if (parsed.data.instrument !== undefined) patch.instrument = parsed.data.instrument;
  if (parsed.data.preferred !== undefined) patch.preferred = parsed.data.preferred;
  if (parsed.data.location !== undefined) patch.location = parsed.data.location;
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
      error: parsed.error.issues[0]?.message ?? "Please check studio item fields.",
    };
  }

  const { error } = await client.from("studio_items").insert({
    header: parsed.data.header,
    subheading: parsed.data.subheading || null,
    description: parsed.data.description || null,
    link: parsed.data.link || null,
    thumbnail_url: parsed.data.thumbnail_url || null,
    is_active: parsed.data.is_active,
    display_order: parsed.data.display_order,
  });

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to add studio space."),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/admin", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: `"${parsed.data.header}" added to Studio.` };
}

export async function updateStudioItemAction(
  id: string,
  input: AdminStudioItemInput,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Studio item ID is required." };

  const parsed = adminStudioItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check studio item fields.",
    };
  }

  const { error } = await client
    .from("studio_items")
    .update({
      header: parsed.data.header,
      subheading: parsed.data.subheading || null,
      description: parsed.data.description || null,
      link: parsed.data.link || null,
      thumbnail_url: parsed.data.thumbnail_url || null,
      is_active: parsed.data.is_active,
      display_order: parsed.data.display_order,
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update studio space."),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/admin", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: `"${parsed.data.header}" updated.` };
}

export async function toggleStudioItemActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Studio item ID is required." };

  const { error } = await client
    .from("studio_items")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to update studio visibility."),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/admin", "/admin/content", "/admin/studio"],
  );
  return {
    ok: true,
    message: isActive ? "Studio space published." : "Studio space hidden.",
  };
}

export async function deleteStudioItemAction(
  id: string,
): Promise<AdminActionResult> {
  const { client } = await getAuthorizedAdminClient();
  if (!id) return { ok: false, error: "Studio item ID is required." };

  const { error } = await client.from("studio_items").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to delete studio space."),
    };
  }

  revalidatePublicAndAdmin(
    ["studio"],
    ["/", "/admin", "/admin/content", "/admin/studio"],
  );
  return { ok: true, message: "Studio space removed." };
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

  const { error } = await client.from("site_settings").upsert(
    {
      id: "default",
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      whatsapp_number: parsed.data.whatsapp_number || null,
      whatsapp_greeting: parsed.data.whatsapp_greeting || null,
      instagram_url: parsed.data.instagram_url || null,
      maps_url: parsed.data.maps_url || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save contact information."),
    };
  }

  revalidatePublicAndAdmin(["site-settings"], ["/", "/admin", "/admin/contact"]);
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

  const { error } = await client.from("site_settings").upsert(
    {
      id: "default",
      academy_name: parsed.data.academy_name,
      short_name: parsed.data.short_name,
      site_description: parsed.data.site_description,
      enquiry_popup_enabled: parsed.data.enquiry_popup_enabled,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    return {
      ok: false,
      error: formatActionError(error, "Unable to save academy settings."),
    };
  }

  revalidatePublicAndAdmin(
    ["site-settings"],
    ["/", "/admin", "/admin/settings"],
  );
  return { ok: true, message: "Academy settings saved." };
}
