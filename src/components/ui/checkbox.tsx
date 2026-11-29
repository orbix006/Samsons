"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Check } from "lucide-react";
import { FormError } from "@/components/ui/form-error";
import { cn } from "@/lib/utils/cn";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  description?: string;
  error?: string;
  containerClassName?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      id,
      label,
      description,
      error,
      disabled,
      className,
      containerClassName,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;
    const errorId = `${checkboxId}-error`;
    const descriptionId = `${checkboxId}-desc`;

    const describedBy =
      [error ? errorId : null, description ? descriptionId : null]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className={cn("w-full", containerClassName)}>
        <label
          htmlFor={checkboxId}
          className={cn(
            "group inline-flex items-start gap-3 select-none",
            disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
          )}
        >
          <span className="relative mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center">
            <input
              ref={ref}
              id={checkboxId}
              type="checkbox"
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
              className={cn(
                "peer h-5 w-5 appearance-none rounded-[6px] border border-sand bg-surface-elevated transition-colors duration-150",
                "checked:border-navy checked:bg-navy",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/25",
                error ? "border-error" : null,
                className,
              )}
              {...props}
            />
            <Check
              aria-hidden="true"
              strokeWidth={2.5}
              className="pointer-events-none absolute h-3.5 w-3.5 text-cream opacity-0 transition-opacity duration-150 peer-checked:opacity-100"
            />
          </span>

          <span className="flex flex-col">
            <span className="text-sm font-medium text-deep-navy">{label}</span>
            {description ? (
              <span id={descriptionId} className="mt-0.5 text-xs text-muted">
                {description}
              </span>
            ) : null}
          </span>
        </label>

        <FormError id={errorId} message={error} />
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";
