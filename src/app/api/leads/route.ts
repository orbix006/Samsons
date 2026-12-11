import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import {
  createContactFormSchema,
  linkLeadSchema,
} from "@/lib/schemas/contact";
import { sendOwnerEnquiryNotification } from "@/lib/services/email";
import {
  checkLeadRateLimit,
  extractTrustedClientIp,
} from "@/lib/services/rate-limit";
import { verifyTurnstileToken } from "@/lib/services/turnstile";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { getActiveMusicClasses } from "@/lib/supabase/queries";
import { sanitizeHttpUrl } from "@/lib/utils/format";
import { logSecurityEvent, logServerError } from "@/lib/utils/logger";
import type { Database } from "../../../../supabase/types/database.types";

interface LeadRequestBody {
  lead_source?: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  eventType?: unknown;
  eventName?: unknown;
  eventDate?: unknown;
  instrument?: unknown;
  preferred?: unknown;
  location?: unknown;
  message?: unknown;
  destinationUrl?: unknown;
  consent?: unknown;
  source?: unknown;
  website?: unknown;
  formStartedAt?: unknown;
  turnstileToken?: unknown;
}

const MIN_HUMAN_FILL_MS = 1000;

function isSupabasePublicConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

function isAllowedOrigin(request: NextRequest): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return true;
  const hostHeader =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!hostHeader) return false;
  try {
    const originHost = new URL(originHeader).host.toLowerCase();
    return originHost === hostHeader.split(",")[0].trim().toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Unified public lead capture endpoint for both Form Leads (Contact Us, Popup,
 * Event Inquiry) and Link Leads (tracked external booking/inquiry links).
 * POST /api/leads
 */
export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    logSecurityEvent("api.leads.csrf_origin_mismatch");
    return NextResponse.json(
      { error: "You don't have permission to access this resource." },
      { status: 403 },
    );
  }

  let body: LeadRequestBody;
  try {
    body = (await request.json()) as LeadRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Honeypot anti-spam trap (silently accept if populated by automated bots)
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // Minimum fill duration check to mitigate instant bot submissions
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

  const isLinkLead = body.lead_source === "link" || body.source === "link_capture";

  if (!isLinkLead) {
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
  }

  const hasServiceRole = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );

  if (!hasServiceRole && !isSupabasePublicConfigured()) {
    return NextResponse.json(
      {
        error:
          "Enquiry storage is not configured on the server yet. Please contact the academy directly.",
      },
      { status: 503 },
    );
  }

  const supabase = hasServiceRole ? createAdminClient() : createPublicClient();

  try {
    if (isLinkLead) {
      const parsedLink = linkLeadSchema.safeParse({
        email: body.email,
        name: typeof body.name === "string" ? body.name : undefined,
        phone: typeof body.phone === "string" ? body.phone : undefined,
        eventName: typeof body.eventName === "string" ? body.eventName : undefined,
        destinationUrl: body.destinationUrl,
        consent: body.consent,
      });

      if (!parsedLink.success) {
        return NextResponse.json(
          {
            error:
              parsedLink.error.issues[0]?.message ??
              "Please enter a valid email and confirm consent to continue.",
          },
          { status: 400 },
        );
      }

      const safeDestUrl = sanitizeHttpUrl(parsedLink.data.destinationUrl);
      if (!safeDestUrl) {
        return NextResponse.json(
          { error: "Invalid external booking destination URL." },
          { status: 400 },
        );
      }

      if (hasServiceRole) {
        const duplicateCutoffIso = new Date(
          Date.now() - 2 * 60 * 1000,
        ).toISOString();
        const { data: recentDup } = await supabase
          .from("leads")
          .select("id")
          .eq("email", parsedLink.data.email)
          .eq("lead_source", "link")
          .eq("destination_url", safeDestUrl)
          .gte("created_at", duplicateCutoffIso)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (recentDup?.id) {
          return NextResponse.json(
            {
              ok: true,
              id: recentDup.id,
              deduplicated: true,
              destinationUrl: safeDestUrl,
              message: "Details recorded. Redirecting to booking link...",
            },
            { status: 200 },
          );
        }
      }

      const generatedId = randomUUID();
      const linkInsert: Database["public"]["Tables"]["leads"]["Insert"] = {
        id: generatedId,
        name: parsedLink.data.name?.trim() || null,
        phone: parsedLink.data.phone?.trim() || null,
        email: parsedLink.data.email,
        lead_source: "link",
        source: "link_capture",
        event_name: parsedLink.data.eventName?.trim() || null,
        destination_url: safeDestUrl,
        status: "new",
      };

      const { error: linkError } = await supabase
        .from("leads")
        .insert(linkInsert);

      if (linkError) {
        logServerError("api.leads.link_insert", linkError);
        return NextResponse.json(
          { error: "Something went wrong. Please try again later." },
          { status: 500 },
        );
      }

      revalidatePath("/admin");
      revalidatePath("/admin/leads");

      await sendOwnerEnquiryNotification({
        email: parsedLink.data.email,
        name: parsedLink.data.name?.trim() || undefined,
        phone: parsedLink.data.phone?.trim() || undefined,
        eventName: parsedLink.data.eventName?.trim() || undefined,
        destinationUrl: safeDestUrl,
        source: "link_capture",
        leadId: generatedId,
      });

      return NextResponse.json(
        {
          ok: true,
          id: generatedId,
          destinationUrl: safeDestUrl,
          message: "Details saved. Redirecting now...",
        },
        { status: 201 },
      );
    }

    // Form Lead path (Contact Us, Website Popup, or Event Inquiry Form)
    const activeClasses = await getActiveMusicClasses();
    const schema = createContactFormSchema(
      activeClasses.length > 0 ? activeClasses.map((item) => item.name) : undefined,
    );

    const parsedForm = schema.safeParse({
      name: body.name,
      phone: body.phone,
      email: body.email,
      eventType: body.eventType,
      eventName: typeof body.eventName === "string" ? body.eventName : undefined,
      eventDate: typeof body.eventDate === "string" ? body.eventDate : undefined,
      instrument: typeof body.instrument === "string" ? body.instrument : undefined,
      preferred: typeof body.preferred === "string" ? body.preferred : undefined,
      location: typeof body.location === "string" ? body.location : undefined,
      message: typeof body.message === "string" ? body.message : undefined,
    });

    if (!parsedForm.success) {
      return NextResponse.json(
        {
          error:
            parsedForm.error.issues[0]?.message ??
            "Please verify all required enquiry fields.",
        },
        { status: 400 },
      );
    }

    const source =
      body.source === "popup"
        ? ("popup" as const)
        : body.source === "event_inquiry"
          ? ("event_inquiry" as const)
          : ("contact_section" as const);

    if (hasServiceRole) {
      const duplicateCutoffIso = new Date(
        Date.now() - 3 * 60 * 1000,
      ).toISOString();
      const { data: recentDuplicate } = await supabase
        .from("leads")
        .select("id")
        .eq("email", parsedForm.data.email)
        .eq("phone", parsedForm.data.phone)
        .eq("lead_source", "form")
        .eq("event_type", parsedForm.data.eventType)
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
    }

    const generatedId = randomUUID();
    const insertPayload: Database["public"]["Tables"]["leads"]["Insert"] = {
      id: generatedId,
      name: parsedForm.data.name,
      phone: parsedForm.data.phone,
      email: parsedForm.data.email,
      lead_source: "form",
      source,
      event_type: parsedForm.data.eventType,
      event_name: parsedForm.data.eventName?.trim() || null,
      event_date: parsedForm.data.eventDate?.trim() || null,
      instrument: parsedForm.data.instrument?.trim() || parsedForm.data.eventType,
      preferred: parsedForm.data.preferred || "offline",
      location: parsedForm.data.location?.trim() || null,
      message: parsedForm.data.message.trim(),
      status: "new",
    };

    const { error: insertError } = await supabase
      .from("leads")
      .insert(insertPayload);

    if (insertError) {
      logServerError("api.leads.form_insert", insertError);
      return NextResponse.json(
        { error: "Something went wrong. Please try again later." },
        { status: 500 },
      );
    }

    revalidatePath("/admin");
    revalidatePath("/admin/leads");

    await sendOwnerEnquiryNotification({
      ...parsedForm.data,
      source,
      leadId: generatedId,
    });

    return NextResponse.json(
      {
        ok: true,
        id: generatedId,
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
