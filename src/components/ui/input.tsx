"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { FormError } from "@/components/ui/form-error";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  iconClassName?: string;
  labelClassName?: string;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      hint,
      error,
      leftIcon,
      rightSlot,
      iconClassName,
      labelClassName,
      className,
      containerClassName,
      disabled,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    const describedBy =
      [error ? errorId : null, hint ? hintId : null]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className={cn("w-full", containerClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className={cn(
              "mb-1.5 block text-sm font-medium text-deep-navy",
              labelClassName,
            )}
          >
            {label}
          </label>
        ) : null}

        <div className="relative flex items-center">
          {leftIcon ? (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-3.5 inline-flex text-brown",
                iconClassName,
              )}
            >
              {leftIcon}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              "w-full rounded-[10px] border bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 transition-colors duration-200",
              "border-sand focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15",
              "disabled:cursor-not-allowed disabled:bg-beige/60 disabled:opacity-65",
              error ? "border-error focus:border-error focus:ring-error/15" : null,
              leftIcon ? "pl-10" : null,
              rightSlot ? "pr-11" : null,
              className,
            )}
            {...props}
          />

          {rightSlot ? (
            <div className="absolute right-2.5 inline-flex items-center">
              {rightSlot}
            </div>
          ) : null}
        </div>

        {hint && !error ? (
          <p id={hintId} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        ) : null}

        <FormError id={errorId} message={error} />
      </div>
    );
  },
);

Input.displayName = "Input";
