import { Suspense } from "react";
import type { Metadata } from "next";
import { Clock, X } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { siteConfig } from "@/lib/config/site";

export const metadata: Metadata = {
  title: `Account Access | ${siteConfig.name}`,
  description:
    "Sign in or create your Music Academy account to access lessons and studio sessions.",
};

async function SessionReasonBanner({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParamsPromise;
  const reason = Array.isArray(params?.reason)
    ? params.reason[0]
    : params?.reason;

  if (reason !== "session_expired") {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-5 flex items-start gap-2.5 rounded-[12px] border border-tan/60 bg-beige/75 px-3.5 py-2.5 text-xs leading-relaxed text-deep-navy"
    >
      <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brown" />
      <p>
        Your session has expired. Please sign in again.
      </p>
    </div>
  );
}

/**
 * Direct `/auth` route matching the compact centered modal card design.
 */
export default function AuthPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden academy-surface-cream p-4 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#0C1629]/25 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-[500px] rounded-[16px] border border-tan/60 bg-cream p-5 text-deep-navy shadow-[0_18px_40px_-18px_rgba(12,22,41,0.32)] sm:p-8">
        <Link
          href={siteConfig.routes.home}
          aria-label="Close and return to homepage"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-tan/65 bg-beige/75 text-deep-navy transition-colors duration-200 motion-reduce:transition-none hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-navy sm:right-5 sm:top-5"
        >
          <X aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
        </Link>

        <Suspense fallback={null}>
          <SessionReasonBanner searchParamsPromise={searchParams} />
        </Suspense>

        <AuthCard variant="modal" headingAs="h1" />
      </div>
    </main>
  );
}
