"use client";

import { Toaster } from "sonner";

export function ToastProvider() {
  return (
    <Toaster
      position="bottom-right"
      closeButton
      toastOptions={{
        style: {
          background: "var(--theme-surface-elevated)",
          color: "var(--theme-deep-navy)",
          border: "1px solid var(--theme-sand)",
          borderRadius: "14px",
          boxShadow:
            "0 18px 42px -16px rgba(12, 22, 41, 0.18), 0 4px 12px -4px rgba(12, 22, 41, 0.08)",
          fontFamily: "var(--font-sans)",
        },
        classNames: {
          title: "text-sm font-medium text-deep-navy",
          description: "text-xs text-muted",
          success: "!border-success/40",
          error: "!border-error/40",
          closeButton:
            "!border-sand !bg-beige !text-dark-brown hover:!bg-sand/70",
        },
      }}
    />
  );
}
