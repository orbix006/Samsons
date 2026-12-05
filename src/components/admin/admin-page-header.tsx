import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui";

export interface AdminPageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-deep-navy sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          {description}
        </p>
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </header>
  );
}
