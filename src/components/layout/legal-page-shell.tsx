import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { siteConfig } from "@/lib/config/site";

export interface LegalPageShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdatedLabel: string;
  siblingLink: {
    label: string;
    href: string;
  };
  children: ReactNode;
}

/**
 * Editorial wrapper shared by the public `/terms` and `/privacy` routes so
 * headings, spacing, and homepage return navigation remain consistent.
 */
export function LegalPageShell({
  eyebrow,
  title,
  subtitle,
  lastUpdatedLabel,
  siblingLink,
  children,
}: LegalPageShellProps) {
  return (
    <main className="flex-1 academy-surface-cream pb-20 pt-28 text-deep-navy sm:pb-28 sm:pt-32">
      <div className="container-academy">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Link
              href={siteConfig.routes.home}
              className="group inline-flex items-center gap-2 text-sm font-medium text-navy transition-colors hover:text-brown focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-navy"
            >
              <ArrowLeft
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none"
              />
              <span>Back to Homepage</span>
            </Link>

            <Link
              href={siblingLink.href}
              className="text-sm font-medium text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-navy hover:decoration-tan"
            >
              {siblingLink.label}
            </Link>
          </div>

          <header className="border-b border-sand pb-8">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-deep-navy sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-dark-brown/85 sm:text-lg">
              {subtitle}
            </p>
            <p className="mt-4 text-xs uppercase tracking-[0.18em] text-brown">
              Last updated: {lastUpdatedLabel}
            </p>
          </header>

          <aside
            aria-label="Draft notice"
            className="mt-8 rounded-[12px] border border-sand bg-beige/55 px-5 py-4 text-sm leading-relaxed text-dark-brown"
          >
            <strong className="font-semibold text-deep-navy">
              Draft template notice:
            </strong>{" "}
            This document is provided for informational website structure only
            and does not constitute legal advice. Replace all bracketed{" "}
            <code className="rounded bg-cream px-1.5 py-0.5 text-xs text-navy">
              [...]
            </code>{" "}
            placeholders with verified academy details and have the final text
            reviewed by qualified legal counsel before live publication.
          </aside>

          <article className="mt-10 space-y-10">{children}</article>

          <nav
            aria-label="Legal page navigation"
            className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-sand pt-8"
          >
            <Link
              href={siteConfig.routes.home}
              className="inline-flex items-center gap-2 text-sm font-medium text-navy transition-colors hover:text-brown"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              <span>Return to {siteConfig.name}</span>
            </Link>

            <Link
              href={siblingLink.href}
              className="text-sm font-medium text-navy underline decoration-sand underline-offset-4 transition-colors hover:text-brown hover:decoration-tan"
            >
              Read {siblingLink.label}
            </Link>
          </nav>
        </div>
      </div>
    </main>
  );
}
