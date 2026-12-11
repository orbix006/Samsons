import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/auth/helpers";
import { getAuthorizedAdminClient } from "@/lib/supabase/admin-queries";
import { logSecurityEvent, logServerError } from "@/lib/utils/logger";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_PRIVATE_DOC_BYTES = 10 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const ALLOWED_PRIVATE_DOC_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
};

const ALLOWED_FOLDERS = new Set([
  "classes",
  "instruments",
  "testimonials",
  "homepage",
  "about",
  "story",
  "studio",
  "gallery",
  "performances",
  "events",
  "videos",
  "media",
  "avatars",
  "branding",
  "documents",
]);

/**
 * Verifies the actual binary magic bytes of an uploaded file against its
 * declared extension so spoofed Content-Type headers cannot bypass validation.
 */
function matchesMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;

  switch (ext) {
    case "jpg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "webp":
      return (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "avif":
    case "mp4":
    case "mov":
      // ISO Base Media File Format container header (`ftyp` at byte offset 4)
      return buf.subarray(4, 8).toString("ascii") === "ftyp";
    case "webm":
      // Matroska/EBML header (`1A 45 DF A3`)
      return (
        buf[0] === 0x1a &&
        buf[1] === 0x45 &&
        buf[2] === 0xdf &&
        buf[3] === 0xa3
      );
    case "pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    default:
      return false;
  }
}

const DISALLOWED_FILE_EXTENSION = /\.(?:exe|dll|bat|cmd|sh|ps1|php|js|mjs|cjs|ts|html|htm|svg|msi|scr|com|pif)$/i;

function isAllowedOrigin(request: Request): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return true;
  const hostHeader =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!hostHeader) return false;
  try {
    return (
      new URL(originHeader).host.toLowerCase() ===
      hostHeader.split(",")[0].trim().toLowerCase()
    );
  } catch {
    return false;
  }
}

/**
 * Authenticated admin media upload handler using Supabase Storage.
 * POST /api/admin/upload
 */
export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    logSecurityEvent("upload.csrf_origin_mismatch");
    return NextResponse.json(
      { error: "You don't have permission to access this resource." },
      { status: 403 },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 503 },
    );
  }

  let client;
  let adminId: string;
  try {
    const auth = await getAuthorizedAdminClient();
    client = auth.client;
    adminId = auth.admin.id;
  } catch {
    logSecurityEvent("upload.unauthorized_attempt");
    return NextResponse.json(
      { error: "Your session has expired. Please sign in again." },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Unable to upload this file. Please check the file and try again." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Unable to upload this file. Please check the file and try again." },
      { status: 400 },
    );
  }

  const rawFileName = file.name.trim();
  if (
    rawFileName.includes("..") ||
    rawFileName.includes("/") ||
    rawFileName.includes("\\") ||
    DISALLOWED_FILE_EXTENSION.test(rawFileName)
  ) {
    logSecurityEvent("upload.unsafe_filename_rejected", { adminId });
    return NextResponse.json(
      { error: "Unable to upload this file. Please check the file and try again." },
      { status: 400 },
    );
  }

  const requestedBucket = formData.get("bucket");
  const isPrivateTarget = requestedBucket === "private-media";

  const imageExt = ALLOWED_IMAGE_TYPES[file.type];
  const videoExt = ALLOWED_VIDEO_TYPES[file.type];
  const docExt = isPrivateTarget ? ALLOWED_PRIVATE_DOC_TYPES[file.type] : undefined;
  const ext = imageExt ?? videoExt ?? docExt;
  const isVideo = Boolean(videoExt);
  const isPdf = Boolean(docExt);

  if (!ext) {
    return NextResponse.json(
      {
        error: isPrivateTarget
          ? "Unsupported format. Upload JPG, PNG, WebP, AVIF, or PDF files."
          : "Unsupported format. Upload JPG, PNG, WebP, AVIF images or MP4, WebM, MOV videos.",
      },
      { status: 400 },
    );
  }

  const maxBytes = isPdf
    ? MAX_PRIVATE_DOC_BYTES
    : isVideo
      ? MAX_VIDEO_BYTES
      : MAX_IMAGE_BYTES;

  if (file.size <= 0 || file.size > maxBytes) {
    return NextResponse.json(
      {
        error: isPdf
          ? "Document must be under 10 MB."
          : isVideo
            ? "Video upload must be under 50 MB."
            : "Image must be under 5 MB.",
      },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesMagicBytes(buffer, ext)) {
    logSecurityEvent("upload.magic_byte_mismatch", {
      adminId,
      declaredMime: file.type,
      ext,
    });
    return NextResponse.json(
      {
        error:
          "The selected file content does not match its declared format. Upload rejected for security.",
      },
      { status: 400 },
    );
  }

  const targetBucket = isPrivateTarget
    ? "private-media"
    : isVideo
      ? "cms-media"
      : requestedBucket === "cms-media"
        ? "cms-media"
        : "class-media";

  const folderRaw = formData.get("folder");
  const folder =
    typeof folderRaw === "string" && ALLOWED_FOLDERS.has(folderRaw)
      ? folderRaw
      : isPrivateTarget
        ? "documents"
        : isVideo
          ? "videos"
          : "classes";

  const objectPath = `${folder}/${Date.now()}-${randomUUID()}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(targetBucket)
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: targetBucket === "private-media" ? "60" : "3600",
      upsert: false,
    });

  if (uploadError) {
    logServerError("upload.storage_error", uploadError, {
      targetBucket,
      folder,
    });

    const missingBucket =
      uploadError.message.toLowerCase().includes("bucket") ||
      uploadError.message.toLowerCase().includes("not found");

    return NextResponse.json(
      {
        error: missingBucket
          ? "Required media storage bucket is not provisioned yet."
          : "Unable to upload this file. Please check the file and try again.",
      },
      { status: missingBucket ? 503 : 500 },
    );
  }

  if (targetBucket === "private-media") {
    const { data: signedData, error: signedError } = await client.storage
      .from("private-media")
      .createSignedUrl(objectPath, 300);

    if (signedError || !signedData?.signedUrl) {
      logServerError("upload.signed_url_error", signedError, { objectPath });
      return NextResponse.json(
        { error: "File stored securely, but temporary preview link failed." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        url: signedData.signedUrl,
        path: objectPath,
        bucket: targetBucket,
        mediaType: isPdf ? "document" : "image",
        expiresInSeconds: 300,
      },
      { status: 201 },
    );
  }

  const {
    data: { publicUrl },
  } = client.storage.from(targetBucket).getPublicUrl(objectPath);

  return NextResponse.json(
    {
      ok: true,
      url: publicUrl,
      path: objectPath,
      bucket: targetBucket,
      mediaType: isVideo ? "video" : "image",
    },
    { status: 201 },
  );
}
