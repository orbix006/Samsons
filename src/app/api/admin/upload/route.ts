import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/auth/helpers";
import { getAuthorizedAdminClient } from "@/lib/supabase/admin-queries";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const STORAGE_BUCKET = "class-media";

/**
 * Authenticated admin media upload handler using Supabase Storage.
 * POST /api/admin/upload
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase Storage is not configured yet." },
      { status: 503 },
    );
  }

  let client;
  try {
    ({ client } = await getAuthorizedAdminClient());
  } catch {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please choose an image file to upload." },
      { status: 400 },
    );
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported format. Upload JPG, PNG, WebP, or AVIF images." },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "Image must be under 5 MB." },
      { status: 400 },
    );
  }

  const folderRaw = formData.get("folder");
  const folder =
    folderRaw === "instruments"
      ? "instruments"
      : folderRaw === "testimonials"
        ? "testimonials"
        : "classes";
  const objectPath = `${folder}/${Date.now()}-${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await client.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    const missingBucket =
      uploadError.message.toLowerCase().includes("bucket") ||
      uploadError.message.toLowerCase().includes("not found");

    return NextResponse.json(
      {
        error: missingBucket
          ? `Supabase Storage bucket "${STORAGE_BUCKET}" was not found. Run supabase/migrations/003_music_classes_extended_fields.sql first.`
          : uploadError.message || "Failed to upload image.",
      },
      { status: missingBucket ? 503 : 500 },
    );
  }

  const {
    data: { publicUrl },
  } = client.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);

  return NextResponse.json(
    {
      ok: true,
      url: publicUrl,
      path: objectPath,
    },
    { status: 201 },
  );
}
