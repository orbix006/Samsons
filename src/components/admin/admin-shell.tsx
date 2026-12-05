"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import {
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  ADMIN_NAV_ITEMS,
  type AdminNavItem,
} from "@/components/admin/admin-nav-config";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAccessibleModal } from "@/hooks";
import { logoutAction } from "@/lib/auth/actions";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface AdminShellUser {
  id: string;
  email: string | null;
  fullName: string | null;
}

export interface AdminShellProps {
  admin: AdminShellUser;
  newLeadsCount?: number | null;
  children: ReactNode;
}

function getInitials(fullName: string | null, email: string | null): string {
  const source = fullName?.trim() || email?.split("@")[0] || "A";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  if (item.href === siteConfig.routes.admin) {
    return pathname === siteConfig.routes.admin;
  }
  if (item.id === "content" && pathname.startsWith(siteConfig.routes.adminStudio)) {
    return true;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({
  admin,
  newLeadsCount = null,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, startLogoutTransition] = useTransition();

  const mobileDrawerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);

  useAccessibleModal({
    isOpen: isMobileSidebarOpen,
    onClose: () => setIsMobileSidebarOpen(false),
    dialogRef: mobileDrawerRef,
    restoreFocusToRef: mobileMenuTriggerRef,
  });

  const displayName = admin.fullName || admin.email || "Administrator";
  const initials = getInitials(admin.fullName, admin.email);

  const handleConfirmLogout = () => {
    startLogoutTransition(async () => {
      await logoutAction();
    });
  };

  const renderSidebarLinks = (compact: boolean, closeDrawer?: () => void) => (
    <nav aria-label="Admin sections" className="flex-1 space-y-1 px-3 py-4">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isNavItemActive(pathname, item);
        const showLeadBadge =
          item.id === "leads" &&
          typeof newLeadsCount === "number" &&
          newLeadsCount > 0;

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={closeDrawer}
            title={compact ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors duration-150",
              compact ? "justify-center px-2" : null,
              active
                ? "bg-navy text-cream shadow-soft"
                : "text-deep-navy hover:bg-beige/85 hover:text-navy",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active
                  ? "text-tan"
                  : "text-brown group-hover:text-navy",
              )}
            />

            {!compact ? (
              <span className="flex flex-1 items-center justify-between gap-2 truncate">
                <span className="truncate">{item.label}</span>
                {showLeadBadge ? (
                  <span
                    className={cn(
                      "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-tan text-[#0C1629]"
                        : "bg-tan/22 text-brown",
                    )}
                  >
                    {newLeadsCount}
                  </span>
                ) : null}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-cream text-deep-navy">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-sand bg-surface-elevated/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              ref={mobileMenuTriggerRef}
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={isMobileSidebarOpen}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-beige/60 text-deep-navy transition-colors hover:border-tan hover:bg-beige lg:hidden"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-beige/55 text-deep-navy transition-colors hover:border-tan hover:bg-beige lg:inline-flex"
            >
              {isCollapsed ? (
                <PanelLeftOpen aria-hidden="true" className="h-4 w-4" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="h-4 w-4" />
              )}
            </button>

            <Link
              href={siteConfig.routes.admin}
              className="inline-flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-navy"
              aria-label="Samson Admin Dashboard"
            >
              <AcademyLogo
                tone="auto"
                variant="compact"
                asLink={false}
                imageClassName="h-[24px] w-auto sm:h-[28px]"
              />
              <span className="hidden rounded-full border border-tan/45 bg-beige/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brown sm:inline-flex">
                Admin
              </span>
            </Link>
          </div>

          {/* Top Bar Right: Website Link, Theme Toggle, Profile, Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={siteConfig.routes.home}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-sand bg-beige/55 px-3 py-1.5 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige md:inline-flex"
            >
              <span>View Site</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
            </Link>

            <ThemeToggle />

            {/* Admin Profile Pill */}
            <div className="flex items-center gap-2.5 rounded-full border border-sand bg-beige/65 py-1 pl-1.5 pr-3">
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold tracking-wider text-cream"
              >
                {initials}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="max-w-[140px] truncate text-xs font-semibold text-deep-navy">
                  {displayName}
                </p>
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-brown">
                  <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                  <span>Admin</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsLogoutConfirmOpen(true)}
              aria-label="Log out of admin panel"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-surface-elevated px-3 text-xs font-medium text-deep-navy transition-colors hover:border-error/45 hover:bg-error/8 hover:text-error sm:px-3.5"
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Admin navigation sidebar"
          className={cn(
            "hidden shrink-0 flex-col border-r border-sand bg-surface-elevated transition-[width] duration-200 lg:flex",
            isCollapsed ? "w-[74px]" : "w-64",
          )}
        >
          {renderSidebarLinks(isCollapsed)}

          <div className="border-t border-sand p-3">
            {!isCollapsed ? (
              <div className="rounded-[10px] bg-beige/65 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
                <p className="font-semibold uppercase tracking-[0.14em] text-brown">
                  {siteConfig.shortName} Conservatory
                </p>
                <p className="mt-0.5 truncate">{admin.email ?? "Verified Session"}</p>
              </div>
            ) : (
              <div className="flex justify-center py-1 text-brown" title={admin.email ?? "Admin"}>
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {isMobileSidebarOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
            <div
              aria-hidden="true"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="fixed inset-0 bg-[#0C1629]/55 backdrop-blur-[2px]"
            />

            <aside
              ref={mobileDrawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation menu"
              tabIndex={-1}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-sand bg-surface-elevated shadow-elevated focus:outline-none"
            >
              <div className="flex h-16 items-center justify-between border-b border-sand px-4">
                <AcademyLogo
                  tone="auto"
                  variant="compact"
                  asLink={false}
                  imageClassName="h-[24px] w-auto"
                />
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  aria-label="Close admin navigation"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-sand bg-beige/60 text-deep-navy"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              {renderSidebarLinks(false, () => setIsMobileSidebarOpen(false))}

              <div className="space-y-2 border-t border-sand p-4">
                <Link
                  href={siteConfig.routes.home}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-beige/65 px-4 py-2 text-xs font-medium text-deep-navy"
                >
                  <span>View Live Website</span>
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
                </Link>
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main Workspace Canvas */}
        <main className="min-w-0 flex-1 academy-surface-cream">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-8 sm:py-9">
            {children}
          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={isLogoutConfirmOpen}
        title="Sign out of Admin Panel?"
        description="Your active admin session will end and you will return to the public Samson Music Academy homepage."
        confirmLabel="Log Out"
        tone="default"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setIsLogoutConfirmOpen(false)}
      />
    </div>
  );
}
