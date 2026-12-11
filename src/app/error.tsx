"use client";

import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { siteConfig } from "@/lib/config/site";

export default function RootRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Route boundary error digest:", error.digest ?? "unknown");
    }
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16 text-center text-deep-navy">
      <div className="w-full max-w-lg space-y-6 rounded-[16px] border border-sand bg-surface-elevated p-8 shadow-elevated sm:p-10">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-error/30 bg-error/10 text-error">
          <AlertTriangle aria-hidden="true" className="h-6 w-6" />
        </span>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brown">
            Unexpected Interruption
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-deep-navy">
            Something went wrong
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            Something went wrong. Please try again later.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={reset}
          >
            Try Again
          </Button>
          <Link
            href={siteConfig.routes.home}
            className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-4 py-2 text-xs font-semibold text-deep-navy transition-colors hover:border-tan hover:bg-beige"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
