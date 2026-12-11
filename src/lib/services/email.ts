import { Resend } from "resend";
import type { ContactFormValues } from "@/lib/schemas/contact";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/services/email.ts must only be imported on the server.",
  );
}

export interface OwnerEnquiryEmailPayload extends Partial<ContactFormValues> {
  email: string;
  source: "contact_section" | "popup" | "event_inquiry" | "link_capture";
  destinationUrl?: string | null;
  leadId?: string;
}

export interface EmailSendResult {
  ok: boolean;
  configured: boolean;
  id?: string;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildOwnerEnquiryHtml(payload: OwnerEnquiryEmailPayload): string {
  const preferredLabel =
    payload.preferred === "offline"
      ? "Offline (In Studio)"
      : payload.preferred === "online"
        ? "Online"
        : "Not Specified";
  const sourceLabel =
    payload.source === "popup"
      ? "Popup Form"
      : payload.source === "event_inquiry"
        ? "Event Inquiry Form"
        : payload.source === "link_capture"
          ? "Tracked Booking Link"
          : "Website Contact Form";

  const rows: Array<[string, string]> = [
    ["Name", payload.name || "Not Provided"],
    ["Phone", payload.phone || "Not Provided"],
    ["Email", payload.email],
    ...(payload.eventType
      ? ([["Event / Interest Type", payload.eventType]] as Array<[string, string]>)
      : []),
    ...(payload.eventName
      ? ([["Event Name", payload.eventName]] as Array<[string, string]>)
      : []),
    ...(payload.eventDate
      ? ([["Preferred Event Date", payload.eventDate]] as Array<[string, string]>)
      : []),
    ...(payload.instrument
      ? ([["Instrument", payload.instrument]] as Array<[string, string]>)
      : []),
    ...(payload.preferred
      ? ([["Preferred Mode", preferredLabel]] as Array<[string, string]>)
      : []),
    ...(payload.location
      ? ([["Location", payload.location]] as Array<[string, string]>)
      : []),
    ...(payload.message?.trim()
      ? ([["Message", payload.message.trim()]] as Array<[string, string]>)
      : []),
    ...(payload.destinationUrl
      ? ([["Destination URL", payload.destinationUrl]] as Array<[string, string]>)
      : []),
    ["Source", sourceLabel],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #E2D5BC;color:#6B4A32;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;width:150px;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #E2D5BC;color:#0C1629;font-size:14px;font-weight:500;">${escapeHtml(val)}</td>
        </tr>
      `,
    )
    .join("");

  const subjectSubject = payload.eventName || payload.eventType || payload.instrument || "Website Lead";
  const displayName = payload.name || payload.email;

  return `
    <div style="background:#FAF6EE;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#0C1629;">
      <div style="max-width:600px;margin:0 auto;background:#FFFDF9;border:1px solid #E2D5BC;border-radius:14px;overflow:hidden;">
        <div style="background:#0C1629;padding:24px 28px;color:#FAF6EE;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#B08968;">New Music Academy Lead</p>
          <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:24px;font-weight:600;color:#FAF6EE;">${escapeHtml(displayName)} &mdash; ${escapeHtml(subjectSubject)}</h1>
        </div>
        <div style="padding:24px 28px;">
          <table style="width:100%;border-collapse:collapse;">
            ${rowsHtml}
          </table>
          ${
            payload.leadId
              ? `<p style="margin:18px 0 0;font-size:12px;color:#5A4B3F;">Reference ID: ${escapeHtml(payload.leadId)}</p>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

/**
 * Sends a notification email to the academy owner via Resend.
 * Never throws so callers can preserve already-saved lead records and report
 * or queue delivery failures separately.
 */
export async function sendOwnerEnquiryNotification(
  payload: OwnerEnquiryEmailPayload,
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const ownerEmail = process.env.OWNER_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !ownerEmail || !fromEmail) {
    return {
      ok: false,
      configured: false,
      error:
        "Resend email notification is not configured (requires RESEND_API_KEY, RESEND_FROM_EMAIL, and OWNER_EMAIL).",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const subjectTopic = payload.eventName || payload.eventType || payload.instrument || "Lead";
    const { data, error } = await resend.emails.send(
      {
        from: fromEmail,
        to: ownerEmail,
        replyTo: payload.email,
        subject: `New Lead: ${payload.name || payload.email} (${subjectTopic})`,
        html: buildOwnerEnquiryHtml(payload),
      },
      payload.leadId
        ? { idempotencyKey: `lead-owner-alert/${payload.leadId}` }
        : undefined,
    );

    if (error) {
      return {
        ok: false,
        configured: true,
        error: error.message || "Resend rejected the email notification.",
      };
    }

    return {
      ok: true,
      configured: true,
      id: data?.id,
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while sending owner notification.",
    };
  }
}
