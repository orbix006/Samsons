"use client";

import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useAccessibleModal } from "@/hooks";

export interface AdminSidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function AdminSidePanel({
  isOpen,
  onClose,
  title,
  subtitle,
  headerActions,
  children,
}: AdminSidePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const subtitleId = useId();

  useAccessibleModal({
    isOpen,
    onClose,
    dialogRef: panelRef,
  });

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#0C1629]/50 backdrop-blur-[2px]"
      />

      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-sand bg-surface-elevated text-deep-navy shadow-elevated focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand bg-beige/40 px-6 py-5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="truncate font-serif text-2xl font-semibold text-deep-navy sm:text-3xl"
            >
              {title}
            </h2>
            {subtitle ? (
              <p id={subtitleId} className="mt-1 text-xs text-muted">
                {subtitle}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close side panel"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-surface-elevated text-deep-navy transition-colors hover:border-tan hover:bg-beige"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
      </aside>
    </div>
  );
}
