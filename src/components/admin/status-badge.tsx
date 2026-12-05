import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "active"
  | "inactive"
  | "new"
  | "contacted"
  | "interested"
  | "trial_scheduled"
  | "converted"
  | "not_interested"
  | "closed"
  | "configured"
  | "unconfigured";

const TONE_CLASSES: Record<BadgeTone, string> = {
  active: "border-success/35 bg-success/12 text-success",
  configured: "border-success/35 bg-success/12 text-success",
  converted: "border-success/35 bg-success/12 text-success",
  new: "border-tan/55 bg-tan/18 text-brown",
  contacted: "border-navy/30 bg-navy/10 text-navy",
  interested: "border-brown/35 bg-brown/12 text-brown",
  trial_scheduled: "border-navy/45 bg-beige text-deep-navy",
  not_interested: "border-error/30 bg-error/8 text-error",
  inactive: "border-sand bg-beige/80 text-muted",
  closed: "border-sand bg-beige/80 text-muted",
  unconfigured: "border-error/35 bg-error/10 text-error",
};

const TONE_LABELS: Record<BadgeTone, string> = {
  active: "Published",
  inactive: "Draft",
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  trial_scheduled: "Trial Class Scheduled",
  converted: "Converted",
  not_interested: "Not Interested",
  closed: "Closed",
  configured: "Configured",
  unconfigured: "Pending",
};

export interface StatusBadgeProps {
  tone: BadgeTone;
  label?: string;
  className?: string;
}

export function StatusBadge({ tone, label, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current opacity-85"
      />
      <span>{label ?? TONE_LABELS[tone]}</span>
    </span>
  );
}
