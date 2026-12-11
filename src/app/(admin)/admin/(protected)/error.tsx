"use client";

import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { siteConfig } from "@/lib/config/site";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Admin boundary error digest:", error.digest ?? "unknown");
    }
  }, [error]);

  return (
    <div className="surface-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-error/12 text-error">
        <AlertTriangle aria-hidden="true" className="h-5 w-5" />
      </span>
      <h2 className="mt-4 font-serif text-2xl font-semibold text-deep-navy">
        Something went wrong while loading this view
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted">
        We couldn&rsquo;t retrieve this admin section right now. Please try
        again or verify your Supabase connection in Settings.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
          href={siteConfig.routes.admin}
          className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-surface-elevated px-4 py-2 text-xs font-semibold text-deep-navy hover:border-tan hover:bg-beige"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
