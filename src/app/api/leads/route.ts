import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createContactFormSchema } from "@/lib/schemas/contact";
import { sendOwnerEnquiryNotification } from "@/lib/services/email";
import {
  checkLeadRateLimit,
  extractTrustedClientIp,
} from "@/lib/services/rate-limit";
import { verifyTurnstileToken } from "@/lib/services/turnstile";
import { createAdminClient } from "@/lib/supabase/admin";
import { getActiveMusicClasses } from "@/lib/supabase/queries";
import type { Database } from "../../../../supabase/types/database.types";

interface LeadRequestBody {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  instrument?: unknown;
  preferred?: unknown;
  location?: unknown;
  message?: unknown;
  source?: unknown;
  website?: unknown;
  formStartedAt?: unknown;
  turnstileToken?: unknown;
}

const MIN_HUMAN_FILL_MS = 1200;

/**
 * Lead capture endpoint for the public Contact section and Enquiry popup.
 * POST /api/leads
 */
export async function POST(request: NextRequest) {
  let body: LeadRequestBody;
  try {
    body = (await request.json()) as LeadRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Honeypot anti-spam trap (reject silently with generic success if populated)
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // Minimum fill duration check to block automated instant submissions
  if (typeof body.formStartedAt === "number") {
    const elapsed = Date.now() - body.formStartedAt;
    if (elapsed >= 0 && elapsed < MIN_HUMAN_FILL_MS) {
      return NextResponse.json(
        { error: "Please take a moment before submitting your enquiry." },
        { status: 400 },
      );
    }
  }

  const clientIp = extractTrustedClientIp(request.headers);

  // Upstash Redis rate limiting (3 requests/IP/hour)
  const rateLimit = await checkLeadRateLimit(clientIp);
  if (rateLimit.configured && !rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          rateLimit.error ??
          "Too many enquiries submitted from this network. Please try again later.",
      },
      { status: 429 },
    );
  }

  // Server-side Cloudflare Turnstile verification (when configured)
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : null;
  const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
  if (turnstileResult.configured && !turnstileResult.ok) {
    return NextResponse.json(
      {
        error:
          turnstileResult.error ??
          "Security verification failed. Please try again.",
      },
      { status: 400 },
    );
  }

  const activeClasses = await getActiveMusicClasses();
  const schema = createContactFormSchema(
    activeClasses.length > 0 ? activeClasses.map((item) => item.name) : undefined,
  );

  const parsed = schema.safeParse({
    name: body.name,
    phone: body.phone,
    email: body.email,
    instrument: body.instrument,
    preferred: body.preferred,
    location: body.location,
    message: typeof body.message === "string" ? body.message : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please verify all required enquiry fields.",
      },
      { status: 400 },
    );
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  ) {
    return NextResponse.json(
      {
        error:
          "Enquiry storage is not configured on the server yet. Please contact the academy directly.",
      },
      { status: 503 },
    );
  }

  const source =
    body.source === "popup" ? ("popup" as const) : ("contact_section" as const);

  const optionalMessage = parsed.data.message?.trim() || null;

  try {
    const supabase = createAdminClient();

    // Prevent accidental duplicate submissions within a 5-minute window
    const duplicateCutoffIso = new Date(
      Date.now() - 5 * 60 * 1000,
    ).toISOString();
    const { data: recentDuplicate } = await supabase
      .from("leads")
      .select("id")
      .eq("email", parsed.data.email)
      .eq("phone", parsed.data.phone)
      .eq("instrument", parsed.data.instrument)
      .gte("created_at", duplicateCutoffIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentDuplicate?.id) {
      return NextResponse.json(
        {
          ok: true,
          id: recentDuplicate.id,
          deduplicated: true,
          message: "Your enquiry has already been received.",
        },
        { status: 200 },
      );
    }

    const basePayload: Database["public"]["Tables"]["leads"]["Insert"] = {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      instrument: parsed.data.instrument,
      preferred: parsed.data.preferred,
      location: parsed.data.location,
      source,
      status: "new",
    };

    const insertPayload: Database["public"]["Tables"]["leads"]["Insert"] =
      optionalMessage
        ? { ...basePayload, message: optionalMessage }
        : basePayload;

    let { data: insertedLead, error: insertError } = await supabase
      .from("leads")
      .insert(insertPayload)
      .select("id")
      .single();

    // Fallback cleanly if `message` column hasn't been added via migration 004 yet
    if (
      insertError &&
      optionalMessage &&
      (insertError.code === "42703" || insertError.code === "PGRST204")
    ) {
      ({ data: insertedLead, error: insertError } = await supabase
        .from("leads")
        .insert(basePayload)
        .select("id")
        .single());
    }

    if (insertError) {
      return NextResponse.json(
        {
          error:
            "Unable to save your enquiry right now. Please try again shortly.",
        },
        { status: 500 },
      );
    }

    // Ensure admin dashboard & leads inbox show new public enquiries immediately
    revalidatePath("/admin");
    revalidatePath("/admin/leads");

    // Best-effort owner email alert via Resend (never fails an already-saved lead)
    await sendOwnerEnquiryNotification({
      ...parsed.data,
      source,
      leadId: insertedLead?.id,
    });

    return NextResponse.json(
      {
        ok: true,
        id: insertedLead?.id,
        message: "Enquiry received successfully.",
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit enquiry right now. Please try again shortly." },
      { status: 500 },
    );
  }
}
