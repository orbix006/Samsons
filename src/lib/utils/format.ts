/**
 * Shared formatting and URL sanitization utilities.
 */
export function formatCurrency(
  amount: number,
  currency = "USD",
  locale = "en-US",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDate(
  date: Date | string,
  locale = "en-US",
): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsed);
}

/**
 * Allows only explicit HTTP/HTTPS URLs; blocks unsafe schemes such as
 * `javascript:` or `data:`.
 */
export function sanitizeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds a `https://wa.me/<digits>` link (or optional `?text=<encoded>` query
 * when a non-empty greeting is supplied) from a configured WhatsApp number,
 * or returns `null` when not configured.
 */
export function buildWhatsAppUrl(
  rawNumber: string | null | undefined,
  greeting?: string,
): string | null {
  if (!rawNumber) {
    return null;
  }

  const digits = rawNumber.replace(/[^\d]/g, "");
  if (digits.length < 8) {
    return null;
  }

  const trimmedGreeting = greeting?.trim();
  if (!trimmedGreeting) {
    return `https://wa.me/${digits}`;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(trimmedGreeting)}`;
}

/**
 * Normalizes a configured phone number into a `tel:` href, or returns `null`
 * if empty/invalid.
 */
export function buildTelHref(rawPhone: string | null | undefined): string | null {
  if (!rawPhone) {
    return null;
  }

  const normalized = rawPhone.replace(/[^\d+]/g, "");
  if (normalized.replace(/\+/g, "").length < 7) {
    return null;
  }

  return `tel:${normalized}`;
}
