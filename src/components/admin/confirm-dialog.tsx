"use client";

import { useId, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui";
import { useAccessibleModal } from "@/hooks";
import { cn } from "@/lib/utils/cn";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useAccessibleModal({
    isOpen,
    onClose: () => {
      if (!isLoading) onCancel();
    },
    dialogRef,
  });

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isLoading) onCancel();
        }}
        className="fixed inset-0 bg-[#0C1629]/55 backdrop-blur-[2px]"
      />

      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-[16px] border border-sand bg-surface-elevated p-6 text-deep-navy shadow-elevated focus:outline-none"
      >
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              tone === "danger"
                ? "bg-error/12 text-error"
                : "bg-tan/18 text-brown",
            )}
          >
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          </span>

          <div className="space-y-1.5">
            <h2
              id={titleId}
              className="font-serif text-xl font-semibold text-deep-navy"
            >
              {title}
            </h2>
            <p id={descriptionId} className="text-sm leading-relaxed text-muted">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isLoading}
            onClick={onConfirm}
            className={
              tone === "danger"
                ? "border-error bg-error text-[#FAF6EE] hover:border-error/90 hover:bg-error/90"
                : undefined
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
