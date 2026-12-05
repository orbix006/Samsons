"use client";

import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useAccessibleModal } from "@/hooks";
import { cn } from "@/lib/utils/cn";

export interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: "md" | "lg";
  children: ReactNode;
}

export function AdminModal({
  isOpen,
  onClose,
  title,
  description,
  size = "md",
  children,
}: AdminModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useAccessibleModal({
    isOpen,
    onClose,
    dialogRef,
  });

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="presentation"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#0C1629]/55 backdrop-blur-[2px]"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[16px] border border-sand bg-surface-elevated text-deep-navy shadow-elevated focus:outline-none",
          size === "lg" ? "max-w-2xl" : "max-w-lg",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand px-6 py-4">
          <div>
            <h2
              id={titleId}
              className="font-serif text-2xl font-semibold text-deep-navy"
            >
              {title}
            </h2>
            {description ? (
              <p id={descId} className="mt-1 text-xs text-muted">
                {description}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-beige/60 text-deep-navy transition-colors hover:border-tan hover:bg-beige"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
