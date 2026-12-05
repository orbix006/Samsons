import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export interface StatCardProps {
  label: string;
  value: number | string | null;
  sublabel: string;
  icon: LucideIcon;
  href?: string;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  href,
}: StatCardProps) {
  const displayValue = value === null || value === undefined ? "—" : value;

  const content = (
    <div
      className={cn(
        "surface-card flex h-full flex-col justify-between gap-4 p-5 transition-all duration-200",
        href
          ? "hover:-translate-y-0.5 hover:border-tan/80 hover:shadow-elevated"
          : null,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brown">
          {label}
        </span>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-sand bg-beige/70 text-brown">
          <Icon aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>

      <div>
        <p className="font-serif text-3xl font-semibold tracking-tight text-deep-navy">
          {displayValue}
        </p>
        <p className="mt-1 text-xs text-muted">{sublabel}</p>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block rounded-[14px] focus-visible:outline-2 focus-visible:outline-navy">
        {content}
      </Link>
    );
  }

  return content;
}

export function StatCardSkeleton() {
  return (
    <div className="surface-card flex flex-col justify-between gap-4 p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-3 w-24 rounded bg-sand/70" />
        <div className="h-9 w-9 rounded-[10px] bg-beige" />
      </div>
      <div className="space-y-2">
        <div className="h-8 w-16 rounded bg-sand/80" />
        <div className="h-3 w-36 rounded bg-beige" />
      </div>
    </div>
  );
}
