"use client";

import type { MouseEvent } from "react";
import { Mail } from "lucide-react";
import Link from "next/link";
import { AcademyLogo } from "@/components/auth/academy-logo";
import {
  BranchDirectionsIcon,
  CallActionButton,
} from "@/components/ui/call-action-button";
import { SocialPlatformIcon } from "@/components/ui/social-platform-icon";
import type { CmsFooterLinkItem } from "@/lib/cms/defaults";
import {
  siteConfig,
  type AcademyBranchLocation,
} from "@/lib/config/site";
import type { PublicSocialLinkRecord } from "@/lib/supabase/queries";
import {
  buildTelHref,
  buildWhatsAppUrl,
  sanitizeHttpUrl,
} from "@/lib/utils/format";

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
    altPhone?: string;
    email?: string;
    address?: string;
    operatingHours?: string;
    whatsappNumber?: string;
    whatsappGreeting?: string;
    instagramUrl?: string;
    mapsUrl?: string;
    branches?: AcademyBranchLocation[];
    description?: string;
  };
  branding?: {
    academyName?: string;
    logoUrl?: string | null;
  };
  socialLinks?: readonly PublicSocialLinkRecord[];
  footerOverrides?: {
    description?: string;
    copyrightText?: string;
    supportingLinks?: CmsFooterLinkItem[];
  };
}

export function SiteFooter({
  contactOverrides,
  branding,
  socialLinks = [],
  footerOverrides,
}: SiteFooterProps = {}) {
  const resolvedBrandName = branding?.academyName?.trim() || siteConfig.name;
  const resolvedPhone =
    contactOverrides?.phone?.trim() || siteConfig.contact.phone;
  const resolvedAltPhone =
    contactOverrides?.altPhone?.trim() || siteConfig.contact.altPhone;
  const resolvedEmail = contactOverrides?.email?.trim() ?? "";
  const resolvedHours = contactOverrides?.operatingHours?.trim() ?? "";
  const resolvedWhatsapp =
    contactOverrides?.whatsappNumber?.trim() ||
    siteConfig.contact.whatsappNumber;
  const resolvedInstagram =
    contactOverrides?.instagramUrl?.trim() || siteConfig.contact.instagramUrl;
  const resolvedBranches =
    contactOverrides?.branches && contactOverrides.branches.length > 0
      ? contactOverrides.branches
      : [...siteConfig.contact.branches];
  const resolvedDescription =
    footerOverrides?.description?.trim() ||
    contactOverrides?.description ||
    siteConfig.description;
  const resolvedCopyright =
    footerOverrides?.copyrightText?.trim() ||
    `© ${siteConfig.copyrightYear} ${resolvedBrandName}. All rights reserved.`;
  const supportingLinks = footerOverrides?.supportingLinks ?? [];

  const instagramUrl = sanitizeHttpUrl(resolvedInstagram);
  const whatsappUrl = buildWhatsAppUrl(resolvedWhatsapp);
  const telHref = buildTelHref(resolvedPhone);
  const altTelHref = buildTelHref(resolvedAltPhone);
  const emailHref = resolvedEmail ? `mailto:${resolvedEmail}` : null;

  const activeSocials: PublicSocialLinkRecord[] =
    socialLinks.length > 0
      ? [...socialLinks]
      : instagramUrl
        ? [
          {
            id: "official-instagram",
            platform: "instagram",
            label: "Instagram",
            handle: siteConfig.contact.instagramHandle,
            url: instagramUrl,
          },
        ]
        : [];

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

  const contactEntries = [
    resolvedPhone && telHref
      ? {
        key: "phone",
        label: `Call: ${resolvedPhone}`,
        href: telHref,
        external: false,
      }
      : null,
    resolvedAltPhone && altTelHref
      ? {
        key: "alt-phone",
        label: `Call: ${resolvedAltPhone}`,
        href: altTelHref,
        external: false,
      }
      : null,
    whatsappUrl
      ? {
        key: "whatsapp",
        label: `WhatsApp: ${resolvedWhatsapp}`,
        href: whatsappUrl,
        external: true,
      }
      : null,
    ...resolvedBranches
      .map((branch) => {
        const safeMap = sanitizeHttpUrl(branch.mapsUrl);
        if (!safeMap) return null;
        return {
          key: `branch-${branch.id}`,
          label: `${branch.location.replace(/, Maharashtra$/i, "")} — Directions`,
          href: safeMap,
          external: true,
        };
      })
      .filter(Boolean),
    instagramUrl
      ? {
        key: "instagram",
        label: `Instagram (${siteConfig.contact.instagramHandle})`,
        href: instagramUrl,
        external: true,
      }
      : null,
    resolvedEmail
      ? {
        key: "email",
        label: resolvedEmail,
        href: emailHref,
        external: false,
      }
      : null,
    resolvedHours
      ? {
        key: "hours",
        label: resolvedHours,
        href: null,
        external: false,
      }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    href: string | null;
    external: boolean;
  }>;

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
          {/* Column 1: Brand & Active Social Media Icons */}
          <div className="space-y-6 border-b border-tan/20 pb-10 lg:col-span-5 lg:border-b-0 lg:pb-0 lg:pr-10">
            <AcademyLogo
              tone="auto"
              variant="primary"
              customLogoSrc={branding?.logoUrl}
              customAlt={resolvedBrandName}
              onClick={handleLogoClick}
            />

            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {resolvedDescription}
            </p>

            <div
              aria-label="Academy social and contact channels"
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              {activeSocials.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${resolvedBrandName} on ${social.label}`}
                  title={social.label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors duration-200 hover:border-tan hover:bg-tan hover:text-[#0C1629] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-tan"
                >
                  <SocialPlatformIcon
                    platform={social.platform}
                    className="h-4 w-4"
                  />
                </a>
              ))}

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat with ${resolvedBrandName} on WhatsApp`}
                  title="WhatsApp"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#25D366]/45 bg-[#25D366]/12 text-[#1b8c45] transition-colors duration-200 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-tan"
                >
                  <svg
                    viewBox="0 0 32 32"
                    fill="currentColor"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <path d="M16.004 3.2c-7.058 0-12.8 5.741-12.8 12.8 0 2.256.59 4.458 1.71 6.4L3.1 29.02l6.786-1.78A12.74 12.74 0 0 0 16.004 28.8c7.058 0 12.8-5.741 12.8-12.8S23.062 3.2 16.004 3.2Zm5.826 15.47c-.32-.16-1.89-.932-2.183-1.038-.293-.107-.506-.16-.72.16-.213.32-.826 1.038-1.013 1.252-.186.214-.373.24-.693.08-.32-.16-1.35-.498-2.572-1.588-.95-.847-1.592-1.894-1.778-2.214-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.213-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.732-.986-2.371-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.092-1.12 2.664s1.146 3.09 1.306 3.304c.16.213 2.256 3.443 5.465 4.828.763.33 1.36.526 1.825.674.766.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.519.266-.746.266-1.385.186-1.519-.08-.133-.293-.213-.613-.373Z" />
                  </svg>
                </a>
              ) : null}

              <BranchDirectionsIcon
                branches={resolvedBranches}
                academyName={resolvedBrandName}
              />

              <CallActionButton
                primaryPhone={resolvedPhone}
                secondaryPhone={resolvedAltPhone}
                academyName={resolvedBrandName}
                variant="icon"
              />
            </div>
          </div>

          {/* Column 2: Quick Navigation & Classes */}
          <nav
            aria-label="Footer navigation"
            className="border-b border-tan/20 pb-10 lg:col-span-3 lg:border-b-0 lg:border-l lg:border-tan/20 lg:px-10 lg:pb-0"
          >
            <h2 className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-deep-navy">
              <span aria-hidden="true" className="h-px w-4 bg-tan" />
              <span>Quick Navigation</span>
            </h2>

            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3">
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

            <div className="mt-6 border-t border-tan/20 pt-5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brown">
                Classes &amp; Programmes
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    href={siteConfig.routes.classesShowcase}
                    className="group inline-flex font-medium text-deep-navy/85 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    <FooterLinkUnderline label="Explore All Classes" />
                  </Link>
                </li>
                <li>
                  <Link
                    href={siteConfig.routes.events}
                    className="group inline-flex font-medium text-deep-navy/85 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    <FooterLinkUnderline label="Explore Our Events" />
                  </Link>
                </li>
              </ul>
            </div>
          </nav>

          {/* Column 3: Contact Us */}
          <div className="lg:col-span-4 lg:border-l lg:border-tan/20 lg:pl-10">
            <h2 className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-deep-navy">
              <span aria-hidden="true" className="h-px w-4 bg-tan" />
              <span>Contact Us</span>
            </h2>

            {contactEntries.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {contactEntries.map((item) => (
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
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                        {item.key === "hours" ? null : (
                          <Mail aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
                        )}
                        <span>{item.label}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-sm text-muted">
                Contact channels can be configured in the Admin Panel.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Darker/Richer Bottom Legal Bar */}
      <div className="border-t border-tan/20 bg-[var(--theme-section-bottom-bg)]">
        <div className="container-academy flex flex-col gap-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{resolvedCopyright}</p>

          <div className="flex flex-wrap items-center gap-6">
            {supportingLinks.map((extra, idx) => {
              const isExternal =
                extra.href.startsWith("http://") ||
                extra.href.startsWith("https://");
              if (isExternal) {
                return (
                  <a
                    key={`${extra.label}-${idx}`}
                    href={extra.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex font-medium text-deep-navy/80 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    <FooterLinkUnderline label={extra.label} />
                  </a>
                );
              }
              return (
                <Link
                  key={`${extra.label}-${idx}`}
                  href={extra.href}
                  className="group inline-flex font-medium text-deep-navy/80 transition-colors duration-200 hover:text-brown motion-reduce:transition-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-tan"
                >
                  <FooterLinkUnderline label={extra.label} />
                </Link>
              );
            })}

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
