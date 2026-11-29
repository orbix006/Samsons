import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FormErrorProps {
  id?: string;
  message?: string;
  className?: string;
}

export function FormError({ id, message, className }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error",
        className,
      )}
    >
      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
