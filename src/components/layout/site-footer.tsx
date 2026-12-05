"use client";

import type { MouseEvent } from "react";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { siteConfig } from "@/lib/config/site";
import {
  buildTelHref,
  buildWhatsAppUrl,
  sanitizeHttpUrl,
} from "@/lib/utils/format";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FooterLinkUnderline({ label }: { label: string }) {
  return (
    <span className="relative inline-block pb-1">
      <span>{label}</span>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[1px] bg-tan/30"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[1px] origin-left scale-x-0 bg-tan transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
      />
    </span>
  );
}

export interface SiteFooterProps {
  contactOverrides?: {
    phone?: string;
    whatsappNumber?: string;
    whatsappGreeting?: string;
    instagramUrl?: string;
    mapsUrl?: string;
    description?: string;
  };
}

export function SiteFooter({ contactOverrides }: SiteFooterProps = {}) {
  const resolvedPhone = contactOverrides?.phone ?? siteConfig.contact.phone;
  const resolvedWhatsapp =
    contactOverrides?.whatsappNumber ?? siteConfig.contact.whatsappNumber;
  const resolvedGreeting =
    contactOverrides?.whatsappGreeting ?? siteConfig.contact.whatsappGreeting;
  const resolvedInstagram =
    contactOverrides?.instagramUrl ?? siteConfig.contact.instagramUrl;
  const resolvedMaps = contactOverrides?.mapsUrl ?? siteConfig.contact.mapsUrl;
  const resolvedDescription =
    contactOverrides?.description ?? siteConfig.description;

  const instagramUrl = sanitizeHttpUrl(resolvedInstagram);
  const mapsUrl = sanitizeHttpUrl(resolvedMaps);
  const whatsappUrl = buildWhatsAppUrl(resolvedWhatsapp, resolvedGreeting);
  const telHref = buildTelHref(resolvedPhone);

  const handleSmoothSectionClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    if (window.location.pathname !== "/") {
      return;
    }

    const target = document.getElementById(sectionId);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (window.location.pathname === "/") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const socialButtons = [
    {
      key: "instagram",
      label: "Instagram",
      ariaLabel: "Visit Samson Music Academy on Instagram",
      href: instagramUrl,
      external: true,
      icon: InstagramIcon,
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      ariaLabel: "Chat with Samson Music Academy on WhatsApp",
      href: whatsappUrl,
      external: true,
      icon: MessageCircle,
    },
    {
      key: "location",
      label: "Location",
      ariaLabel: "Open Samson Music Academy location in Google Maps",
      href: mapsUrl,
      external: true,
      icon: MapPin,
    },
    {
      key: "call",
      label: "Call",
      ariaLabel: "Call Samson Music Academy",
      href: telHref,
      external: false,
      icon: Phone,
    },
  ] as const;

  const contactLinks = [
    {
      key: "instagram",
      label: "Instagram",
      missingLabel: "Instagram (configure URL)",
      href: instagramUrl,
      external: true,
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      missingLabel: "WhatsApp (configure number)",
      href: whatsappUrl,
      external: true,
    },
    {
      key: "maps",
      label: "Google Maps",
      missingLabel: "Google Maps (configure URL)",
      href: mapsUrl,
      external: true,
    },
    {
      key: "phone",
      label: resolvedPhone || "Phone",
      missingLabel: "Phone (configure number)",
      href: telHref,
      external: false,
    },
  ] as const;

  return (
    <footer className="relative border-t border-tan/35 academy-surface-footer text-deep-navy">
      {/* Subtle Top Accent Seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tan/75 to-transparent"
      />

      <div className="container-academy pt-20 pb-16 sm:pt-24 sm:pb-20 lg:pt-28 lg:pb-24">
        {/* Top 3-Column Editorial Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Column 1: Brand & Social Icon Buttons */}
          <div className="space-y-6 border-b border-tan/20 pb-10 lg:col-span-5 lg:border-b-0 lg:pb-0 lg:pr-10">
            <AcademyLogo
              tone="auto"
              variant="primary"
              onClick={handleLogoClick}
            />

            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {resolvedDescription}
            </p>

            <div
              aria-label="Academy social and contact channels"
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              {socialButtons.map((item) => {
                const Icon = item.icon;
                if (!item.href) {
                  return (
                    <span
                      key={item.key}
                      aria-label={`${item.label} (not configured yet)`}
                      title={`${item.label} URL/number not configured yet`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/35 bg-surface-elevated/70 text-brown/75 cursor-not-allowed"
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                  );
                }

                return (
                  <a
                    key={item.key}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    aria-label={item.ariaLabel}
                    title={item.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Explore */}
          <nav
            aria-label="Footer exploration links"
            className="border-b border-tan/20 pb-10 lg:col-span-3 lg:border-b-0 lg:border-l lg:border-tan/20 lg:px-10 lg:pb-0"
          >
            <h2 className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-deep-navy">
              <span aria-hidden="true" className="h-px w-4 bg-tan" />
              <span>Explore</span>
            </h2>

            <ul className="mt-5 space-y-3.5">
              {siteConfig.footerExploreLinks.map((item) => (
                <li key={item.sectionId}>
                  <Link
                    href={item.href}
                    onClick={(event) =>
                      handleSmoothSectionClick(event, item.sectionId)
                    }
                    className="group inline-flex text-sm font-medium text-deep-navy/85 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    <FooterLinkUnderline label={item.label} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: Contact Us */}
          <div className="lg:col-span-4 lg:border-l lg:border-tan/20 lg:pl-10">
            <h2 className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-deep-navy">
              <span aria-hidden="true" className="h-px w-4 bg-tan" />
              <span>Contact Us</span>
            </h2>

            <ul className="mt-5 space-y-3.5">
              {contactLinks.map((item) => (
                <li key={item.key}>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="group inline-flex text-sm font-medium text-deep-navy/85 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                    >
                      <FooterLinkUnderline label={item.label} />
                    </a>
                  ) : (
                    <span className="inline-flex text-sm text-muted">
                      {item.missingLabel}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Darker/Richer Bottom Legal Bar */}
      <div className="border-t border-tan/20 bg-[var(--theme-section-bottom-bg)]">
        <div className="container-academy flex flex-col gap-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {siteConfig.copyrightYear} {siteConfig.name}. All rights
            reserved.
          </p>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href={siteConfig.routes.terms}
              className="group inline-flex font-medium text-deep-navy/80 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
            >
              <FooterLinkUnderline label="Terms of Service" />
            </Link>
            <Link
              href={siteConfig.routes.privacy}
              className="group inline-flex font-medium text-deep-navy/80 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
            >
              <FooterLinkUnderline label="Privacy Policy" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
