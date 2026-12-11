import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/lib/utils/cn";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  as?: "h1" | "h2" | "h3";
  align?: "left" | "center";
  className?: string;
}

const HEADING_SIZE_CLASSES: Record<"h1" | "h2" | "h3", string> = {
  h1: "text-4xl sm:text-5xl lg:text-6xl leading-[1.08]",
  h2: "text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12]",
  h3: "text-2xl sm:text-3xl leading-[1.18]",
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  as = "h2",
  align = "left",
  className,
}: SectionHeadingProps) {
  const HeadingTag = as;
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isCentered ? "items-center text-center mx-auto max-w-2xl" : "items-start text-left max-w-2xl",
        className,
      )}
    >
      {eyebrow ? (
        <Eyebrow withRule={!isCentered}>{eyebrow}</Eyebrow>
      ) : null}
      <HeadingTag
        className={cn(
          "font-serif font-semibold tracking-tight text-deep-navy",
          HEADING_SIZE_CLASSES[as],
        )}
      >
        {title}
      </HeadingTag>
      {description ? (
        typeof description === "string" && description.includes("\n\n") ? (
          <div className="space-y-3 text-base sm:text-[1.0625rem] leading-relaxed text-muted">
            {description
              .split(/\n\n+/)
              .map((part) => part.trim())
              .filter(Boolean)
              .map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
          </div>
        ) : (
          <p className="text-base sm:text-[1.0625rem] leading-relaxed text-muted">
            {description}
          </p>
        )
      ) : null}
    </div>
  );
}
