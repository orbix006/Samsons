import { AlertTriangle, Database } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface ErrorBannerProps {
  title?: string;
  message: string;
  schemaMissing?: boolean;
  className?: string;
}

export function ErrorBanner({
  title,
  message,
  schemaMissing = false,
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-[14px] border p-4 sm:flex-row sm:items-start sm:justify-between",
        schemaMissing
          ? "border-tan/55 bg-tan/12 text-deep-navy"
          : "border-error/35 bg-error/8 text-deep-navy",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
            schemaMissing
              ? "bg-tan/20 text-brown"
              : "bg-error/15 text-error",
          )}
        >
          {schemaMissing ? (
            <Database aria-hidden="true" className="h-4 w-4" />
          ) : (
            <AlertTriangle aria-hidden="true" className="h-4 w-4" />
          )}
        </span>
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-deep-navy">
            {title ??
              (schemaMissing
                ? "Supabase Table Setup Required"
                : "Unable to Load Database Records")}
          </p>
          <p className="text-muted">{message}</p>
        </div>
      </div>

      {schemaMissing ? (
        <Link
          href={`${siteConfig.routes.adminSettings}#database-schema`}
          className="inline-flex shrink-0 items-center rounded-full border border-tan/55 bg-surface-elevated px-3.5 py-1.5 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige"
        >
          View Schema SQL
        </Link>
      ) : null}
    </div>
  );
}
