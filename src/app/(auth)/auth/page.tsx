import type { Metadata } from "next";
import { X } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { siteConfig } from "@/lib/config/site";

export const metadata: Metadata = {
  title: `Account Access | ${siteConfig.name}`,
  description:
    "Sign in or create your Music Academy account to access lessons and studio sessions.",
};

/**
 * Direct `/auth` route matching the compact centered modal card design
 * (without the old split-screen left photo panel).
 */
export default function AuthPage() {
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

        <AuthCard variant="modal" headingAs="h1" />
      </div>
    </main>
  );
}
