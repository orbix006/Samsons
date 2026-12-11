import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logSecurityEvent } from "@/lib/utils/logger";

const revalidateSchema = z.object({
  tag: z.enum([
    "classes",
    "studio",
    "gallery",
    "testimonials",
    "site-settings",
    "site-content",
    "social-links",
  ]),
});

function constantTimeSecretMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * On-demand cache revalidation endpoint for public CMS/Supabase sections.
 * POST /api/revalidate
 * Requires `REVALIDATION_SECRET` via `x-revalidation-secret` or Bearer header.
 */
export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATION_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "Cache revalidation is unavailable on this server." },
      { status: 503 },
    );
  }

  const headerSecret =
    request.headers.get("x-revalidation-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";

  if (!headerSecret || !constantTimeSecretMatch(headerSecret, expectedSecret)) {
    logSecurityEvent("revalidate.unauthorized_attempt");
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request format." }, { status: 400 });
  }

  const parsed = revalidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid revalidation target." },
      { status: 400 },
    );
  }

  revalidateTag(parsed.data.tag, { expire: 0 });

  return NextResponse.json({
    revalidated: true,
    tag: parsed.data.tag,
  });
}
