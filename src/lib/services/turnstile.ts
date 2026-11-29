if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: lib/services/turnstile.ts must only be imported on the server.",
  );
}

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileVerificationResult {
  ok: boolean;
  configured: boolean;
  error?: string;
}

interface TurnstileApiResponse {
  success?: boolean;
  "error-codes"?: string[];
}

/**
 * Verifies a Cloudflare Turnstile token on the server using the private
 * `TURNSTILE_SECRET_KEY`. Never trusts client-side state.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string | null,
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    return {
      ok: false,
      configured: false,
      error: "Spam protection is not configured on the server.",
    };
  }

  const normalizedToken = typeof token === "string" ? token.trim() : "";
  if (!normalizedToken) {
    return {
      ok: false,
      configured: true,
      error: "Verification token is missing. Please try submitting again.",
    };
  }

  const formBody = new URLSearchParams({
    secret: secretKey,
    response: normalizedToken,
  });

  if (remoteIp && remoteIp !== "unknown") {
    formBody.set("remoteip", remoteIp);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formBody.toString(),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        configured: true,
        error: "Unable to verify security check. Please try again.",
      };
    }

    const result = (await response.json()) as TurnstileApiResponse;
    if (!result.success) {
      return {
        ok: false,
        configured: true,
        error: "Security verification expired or failed. Please try again.",
      };
    }

    return { ok: true, configured: true };
  } catch {
    return {
      ok: false,
      configured: true,
      error: "Security verification service unavailable. Please try again.",
    };
  }
}
