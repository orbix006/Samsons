"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, MapPin, Phone } from "lucide-react";
import type { AcademyBranchLocation } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";
import { buildTelHref, sanitizeHttpUrl } from "@/lib/utils/format";

export interface CallActionButtonProps {
  primaryPhone: string;
  secondaryPhone?: string;
  academyName?: string;
  variant?: "pill" | "icon" | "drawer";
  label?: string;
  className?: string;
}

export function CallActionButton({
  primaryPhone,
  secondaryPhone,
  academyName = "Samson's Music Academy",
  variant = "pill",
  label = "Call Now",
  className,
}: CallActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const numbers = [
    primaryPhone.trim()
      ? { display: primaryPhone.trim(), href: buildTelHref(primaryPhone), tag: "Primary" }
      : null,
    secondaryPhone?.trim()
      ? {
          display: secondaryPhone.trim(),
          href: buildTelHref(secondaryPhone),
          tag: "Additional",
        }
      : null,
  ].filter(
    (item): item is { display: string; href: string; tag: string } =>
      Boolean(item && item.href),
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  if (numbers.length === 0) {
    return null;
  }

  if (numbers.length === 1) {
    const only = numbers[0];
    if (variant === "icon") {
      return (
        <a
          href={only.href}
          aria-label={`Call ${academyName} at ${only.display}`}
          title={`Call ${only.display}`}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-tan",
            className,
          )}
        >
          <Phone aria-hidden="true" className="h-4 w-4" />
        </a>
      );
    }

    return (
      <a
        href={only.href}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-navy/35 bg-transparent px-4 py-2 text-xs font-semibold tracking-wide text-deep-navy transition-colors hover:border-tan hover:bg-tan/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
          className,
        )}
      >
        <Phone aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <div ref={wrapperRef} className="relative inline-block text-left">
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-label={`Call ${academyName} — choose phone number`}
          title="Call Us"
          className={cn(
            "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-tan",
            className,
          )}
        >
          <Phone aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : variant === "drawer" ? (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className={cn(
            "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-beige/70 px-3 text-xs font-medium text-deep-navy hover:border-tan",
            className,
          )}
        >
          <Phone aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
          <span>{label}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3 w-3 transition-transform",
              isOpen ? "rotate-180" : "",
            )}
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className={cn(
            "inline-flex cursor-pointer items-center gap-2 rounded-full bg-navy px-4 py-2 text-xs font-semibold tracking-wide text-cream shadow-soft transition-colors hover:bg-deep-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
            className,
          )}
        >
          <Phone aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{label}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              isOpen ? "rotate-180" : "",
            )}
          />
        </button>
      )}

      {isOpen ? (
        <div
          role="menu"
          aria-label="Choose phone number to call"
          className={cn(
            "z-40 mt-2 min-w-[230px] rounded-[12px] border border-tan/45 bg-surface-elevated p-2 shadow-elevated",
            variant === "drawer"
              ? "absolute bottom-full right-0 mb-2 mt-0"
              : "absolute left-0 top-full",
          )}
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brown">
            Choose a Contact Number
          </p>
          <div className="space-y-1">
            {numbers.map((item) => (
              <a
                key={item.href}
                href={item.href}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-xs font-medium text-deep-navy transition-colors hover:bg-beige"
              >
                <span className="flex items-center gap-2">
                  <Phone aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
                  <span>{item.display}</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted">
                  {item.tag}
                </span>
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export interface BranchDirectionsIconProps {
  branches: readonly AcademyBranchLocation[];
  academyName?: string;
}

export function BranchDirectionsIcon({
  branches,
  academyName = "Samson's Music Academy",
}: BranchDirectionsIconProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const validBranches = branches
    .map((branch) => ({
      ...branch,
      safeUrl: sanitizeHttpUrl(branch.mapsUrl),
    }))
    .filter((branch): branch is AcademyBranchLocation & { safeUrl: string } =>
      Boolean(branch.safeUrl),
    );

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  if (validBranches.length === 0) return null;

  if (validBranches.length === 1) {
    return (
      <a
        href={validBranches[0].safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${academyName} — ${validBranches[0].name} on Google Maps`}
        title={validBranches[0].name}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-tan"
      >
        <MapPin aria-hidden="true" className="h-4 w-4" />
      </a>
    );
  }

  return (
    <div ref={wrapperRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Get directions to ${academyName} branches`}
        title="Our Locations"
        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] focus-visible:outline-2 focus-visible:outline-tan"
      >
        <MapPin aria-hidden="true" className="h-4 w-4" />
      </button>

      {isOpen ? (
        <div
          role="menu"
          aria-label="Choose branch for Google Maps directions"
          className="absolute left-0 top-full z-40 mt-2 min-w-[240px] rounded-[12px] border border-tan/45 bg-surface-elevated p-2 shadow-elevated"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brown">
            Select Branch Location
          </p>
          <div className="space-y-1">
            {validBranches.map((branch) => (
              <a
                key={branch.id}
                href={branch.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-xs font-medium text-deep-navy transition-colors hover:bg-beige"
              >
                <span className="min-w-0">
                  <span className="block truncate">{branch.name}</span>
                  <span className="block truncate text-[11px] font-normal text-muted">
                    {branch.location}
                  </span>
                </span>
                <ExternalLink
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-brown"
                />
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
