import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface EyebrowProps {
  children: ReactNode;
  withRule?: boolean;
  tone?: "default" | "light";
  className?: string;
}

export function Eyebrow({
  children,
  withRule = true,
  tone = "default",
  className,
}: EyebrowProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em]",
        tone === "light" ? "text-sand" : "text-brown",
        className,
      )}
    >
      {withRule ? (
        <span
          aria-hidden="true"
          className="h-px w-6 bg-tan"
        />
      ) : null}
      <span>{children}</span>
    </div>
  );
}
