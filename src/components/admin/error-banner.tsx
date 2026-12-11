import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ErrorBannerProps {
  title?: string;
  message: string;
  schemaMissing?: boolean;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorBanner({
  title,
  message,
  onRetry,
  retryLabel = "Retry",
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-[14px] border border-error/35 bg-error/8 p-4 text-deep-navy sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-error/15 text-error">
          <AlertTriangle aria-hidden="true" className="h-4 w-4" />
        </span>
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-deep-navy">
            {title ?? "Unable to load this information"}
          </p>
          <p className="text-muted">{message}</p>
        </div>
      </div>

      {onRetry ? (
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-error/35 bg-surface-elevated px-3.5 py-1.5 text-xs font-semibold text-deep-navy transition-colors hover:border-tan hover:bg-beige"
          >
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{retryLabel}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
