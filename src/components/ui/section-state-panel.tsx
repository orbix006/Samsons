import type { ReactNode } from "react";
import { AlertTriangle, type LucideIcon } from "lucide-react";
import { SectionRetryButton } from "@/components/ui/section-retry-button";
import { cn } from "@/lib/utils/cn";

export interface SectionStatePanelProps {
  variant: "empty" | "error";
  icon?: LucideIcon;
  title: string;
  description?: string;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionStatePanel({
  variant,
  icon: Icon,
  title,
  description,
  retryLabel = "Try Again",
  action,
  className,
}: SectionStatePanelProps) {
  const isError = variant === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "rounded-[14px] border px-6 py-12 text-center shadow-soft",
        isError
          ? "border-error/35 bg-error/6 text-deep-navy"
          : "border-sand bg-surface-elevated/90 text-deep-navy",
        className,
      )}
    >
      <div
        className={cn(
          "mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-full border",
          isError
            ? "border-error/30 bg-error/10 text-error"
            : "border-sand bg-beige text-brown",
        )}
      >
        {isError ? (
          <AlertTriangle aria-hidden="true" className="h-5 w-5" />
        ) : Icon ? (
          <Icon aria-hidden="true" className="h-5 w-5" />
        ) : null}
      </div>

      <p className="font-serif text-xl font-semibold text-deep-navy sm:text-2xl">
        {title}
      </p>

      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}

      {isError ? (
        <div className="mt-5 flex justify-center">
          <SectionRetryButton label={retryLabel} />
        </div>
      ) : action ? (
        <div className="mt-5 flex justify-center">{action}</div>
      ) : null}
    </div>
  );
}
