import type { MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export type LogoVariant = "primary" | "compact" | "icon";

export interface AcademyLogoProps {
  tone?: "light" | "dark" | "auto";
  variant?: LogoVariant;
  asLink?: boolean;
  priority?: boolean;
  customLogoSrc?: string | null;
  customAlt?: string | null;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  imageClassName?: string;
}

const DEFAULT_SIZE_CLASSES: Record<LogoVariant, string> = {
  primary: "h-10 w-auto sm:h-11",
  compact: "h-[26px] w-auto sm:h-8",
  icon: "h-9 w-9",
};

const IMAGE_SIZES: Record<LogoVariant, string> = {
  primary: "(max-width: 640px) 160px, 180px",
  compact: "(max-width: 640px) 140px, 170px",
  icon: "44px",
};

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

function resolveLogoAsset(variant: LogoVariant, tone: "light" | "dark") {
  if (variant === "icon") {
    return siteConfig.logo.icon;
  }

  if (variant === "compact") {
    return tone === "light" ? siteConfig.logo.compactLight : siteConfig.logo.compact;
  }

  return tone === "light" ? siteConfig.logo.light : siteConfig.logo.primary;
}

export function AcademyLogo({
  tone = "auto",
  variant = "compact",
  asLink = true,
  priority = false,
  customLogoSrc,
  customAlt,
  onClick,
  className,
  imageClassName,
}: AcademyLogoProps) {
  const customSrc = customLogoSrc?.trim() || null;
  const resolvedAlt = customAlt?.trim() || siteConfig.name;

  const renderSingleImage = (
    resolvedTone: "light" | "dark",
    extraClassName?: string,
  ) => {
    const asset = resolveLogoAsset(variant, resolvedTone);
    return (
      <Image
        src={asset.src}
        alt={customAlt?.trim() || asset.alt}
        width={asset.width}
        height={asset.height}
        loading="eager"
        fetchPriority={priority ? "high" : undefined}
        sizes={IMAGE_SIZES[variant]}
        className={cn(
          "select-none object-contain",
          DEFAULT_SIZE_CLASSES[variant],
          imageClassName,
          extraClassName,
        )}
      />
    );
  };

  const logoContent = customSrc ? (
    <Image
      src={customSrc}
      alt={resolvedAlt}
      width={180}
      height={48}
      unoptimized={!isNextImageConfiguredSrc(customSrc)}
      loading="eager"
      fetchPriority={priority ? "high" : undefined}
      sizes={IMAGE_SIZES[variant]}
      className={cn(
        "select-none object-contain",
        DEFAULT_SIZE_CLASSES[variant],
        imageClassName,
      )}
    />
  ) : tone === "auto" && variant !== "icon" ? (
    <>
      {renderSingleImage("dark", "theme-light-only")}
      {renderSingleImage("light", "theme-dark-only")}
    </>
  ) : (
    renderSingleImage(tone === "light" ? "light" : "dark")
  );

  if (!asLink) {
    return (
      <span className={cn("inline-flex items-center", className)}>
        {logoContent}
      </span>
    );
  }

  return (
    <Link
      href={siteConfig.routes.home}
      onClick={onClick}
      aria-label={`${resolvedAlt} home`}
      className={cn(
        "inline-flex items-center rounded-md transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
        className,
      )}
    >
      {logoContent}
    </Link>
  );
}

export { AcademyLogo as Logo };
