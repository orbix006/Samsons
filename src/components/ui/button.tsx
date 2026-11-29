"use client";

import { forwardRef, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "cream"
  | "outline-light"
  | "tan";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-navy text-cream border border-navy shadow-soft hover:bg-deep-navy hover:border-deep-navy",
  secondary:
    "bg-beige text-dark-brown border border-sand hover:bg-sand/70",
  outline:
    "bg-transparent text-navy border border-navy/30 hover:border-navy hover:bg-beige/60",
  ghost:
    "bg-transparent text-navy border border-transparent hover:bg-beige/70",
  cream:
    "bg-cream text-deep-navy border border-cream shadow-soft hover:bg-beige hover:border-beige",
  "outline-light":
    "bg-transparent text-cream border border-sand/45 hover:border-cream hover:bg-cream/10",
  tan:
    "bg-tan text-[#0C1629] border border-tan shadow-soft transition-all duration-200 hover:bg-[#A17B5B] hover:border-[#A17B5B] hover:shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs tracking-wide",
  md: "h-11 px-6 text-sm",
  lg: "h-12 px-8 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      type = "button",
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || isLoading);
    const prefersReducedMotion = useReducedMotion();
    const disableMotion = isDisabled || Boolean(prefersReducedMotion);

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        whileHover={disableMotion ? undefined : { y: -1 }}
        whileTap={disableMotion ? undefined : { scale: 0.985 }}
        transition={
          prefersReducedMotion ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }
        }
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-[999px] font-medium transition-colors duration-200 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-55",
          variant === "outline-light"
            ? "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            : null,
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <LoadingSpinner size="sm" label="Submitting" />
        ) : leftIcon ? (
          <span aria-hidden="true" className="inline-flex shrink-0">
            {leftIcon}
          </span>
        ) : null}
        <span>{children}</span>
        {!isLoading && rightIcon ? (
          <span aria-hidden="true" className="inline-flex shrink-0">
            {rightIcon}
          </span>
        ) : null}
      </motion.button>
    );
  },
);

Button.displayName = "Button";
