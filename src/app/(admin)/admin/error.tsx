"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin boundary error:", error);
  }, [error]);

  return (
    <div className="surface-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-error/12 text-error">
        <AlertTriangle aria-hidden="true" className="h-5 w-5" />
      </span>
      <h2 className="mt-4 font-serif text-2xl font-semibold text-deep-navy">
        Something went wrong in this admin view
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted">
        {error.message ||
          "An unexpected error occurred while loading admin data. Please retry or review your Supabase configuration."}
      </p>
      <div className="mt-6">
        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={reset}
        >
          Try Again
        </Button>
      </div>
    </div>
  );
}
