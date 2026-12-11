import { ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/config/site";

export const metadata = {
  title: `Unauthorized Access | ${siteConfig.name}`,
};

export default function Forbidden403Page() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16 text-center text-deep-navy">
      <div className="w-full max-w-lg space-y-6 rounded-[16px] border border-sand bg-surface-elevated p-8 shadow-elevated sm:p-10">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-error/30 bg-error/10 text-error">
          <ShieldAlert aria-hidden="true" className="h-6 w-6" />
        </span>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-error">
            403 · Access Restricted
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-deep-navy sm:text-4xl">
            Unauthorized Access
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            You don&rsquo;t have permission to access this resource. Only
            authorized {siteConfig.shortName} administrators can view internal
            management tools.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={siteConfig.routes.home}
            className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-cream shadow-soft transition-colors hover:bg-deep-navy"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Return to Website</span>
          </Link>
          <Link
            href={siteConfig.routes.auth}
            className="inline-flex items-center rounded-full border border-sand bg-cream px-4 py-2.5 text-xs font-semibold text-deep-navy transition-colors hover:border-tan hover:bg-beige"
          >
            Switch Account
          </Link>
        </div>
      </div>
    </main>
  );
}
