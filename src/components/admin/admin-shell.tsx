"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from "lucide-react";
import Image from "next/image";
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
import { adminLogoutAction } from "@/lib/auth/actions";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export interface AdminShellUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
}

export interface AdminNotificationItem {
  id: string;
  name: string;
  instrument: string;
  createdAt: string;
}

export interface AdminShellBranding {
  shortName?: string;
  academyName?: string;
  logoUrl?: string | null;
}

export interface AdminShellProps {
  admin: AdminShellUser;
  branding?: AdminShellBranding;
  newLeadsCount?: number | null;
  unreadLeads?: AdminNotificationItem[];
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
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function resolveCurrentPageTitle(pathname: string): string {
  const matched = ADMIN_NAV_ITEMS.find((item) => isNavItemActive(pathname, item));
  if (matched) {
    return matched.label;
  }
  if (
    pathname.startsWith(siteConfig.routes.adminClassManagement) ||
    pathname.startsWith(siteConfig.routes.adminStudio) ||
    pathname.startsWith("/admin/portfolio")
  ) {
    return "Performances & Events";
  }
  if (pathname.startsWith(siteConfig.routes.adminContent)) {
    return "Website Content";
  }
  if (pathname.startsWith(siteConfig.routes.adminContact)) {
    return "Contact Information";
  }
  if (pathname.startsWith(siteConfig.routes.adminSocial)) {
    return "Social Media";
  }
  if (pathname.startsWith(siteConfig.routes.adminSettings)) {
    return "Settings";
  }
  return "Dashboard";
}

function formatNotificationTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "Recent";
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function AdminShell({
  admin,
  branding,
  newLeadsCount = null,
  unreadLeads = [],
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openNotificationsPath, setOpenNotificationsPath] = useState<string | null>(
    null,
  );
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, startLogoutTransition] = useTransition();

  const mobileDrawerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const notificationWrapperRef = useRef<HTMLDivElement>(null);

  useAccessibleModal({
    isOpen: isMobileSidebarOpen,
    onClose: () => setIsMobileSidebarOpen(false),
    dialogRef: mobileDrawerRef,
    restoreFocusToRef: mobileMenuTriggerRef,
  });

  const isNotificationsOpen = openNotificationsPath === pathname;

  useEffect(() => {
    const mq = window.matchMedia?.("(min-width: 1024px)");
    if (!mq) return;
    const handleResize = (event: MediaQueryListEvent) => {
      if (event.matches) setIsMobileSidebarOpen(false);
    };
    mq.addEventListener("change", handleResize);
    return () => mq.removeEventListener("change", handleResize);
  }, []);

  useEffect(() => {
    if (!isNotificationsOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        notificationWrapperRef.current &&
        !notificationWrapperRef.current.contains(event.target as Node)
      ) {
        setOpenNotificationsPath(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenNotificationsPath(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isNotificationsOpen]);

  const displayName = admin.fullName || admin.email || "Administrator";
  const initials = getInitials(admin.fullName, admin.email);
  const currentPageTitle = resolveCurrentPageTitle(pathname);
  const unreadCount =
    typeof newLeadsCount === "number" ? newLeadsCount : unreadLeads.length;

  const handleConfirmLogout = () => {
    startLogoutTransition(async () => {
      await adminLogoutAction();
    });
  };

  const renderSidebarLinks = (compact: boolean, closeDrawer?: () => void) => (
    <nav aria-label="Admin sections" className="relative z-10 flex-1 space-y-1.5 px-3 py-4">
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
            onClick={() => {
              setOpenNotificationsPath(null);
              closeDrawer?.();
            }}
            title={compact ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 select-none pointer-events-auto",
              compact ? "justify-center px-2" : null,
              active
                ? "bg-navy text-cream shadow-soft"
                : "text-deep-navy hover:bg-tan/16 hover:text-deep-navy",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active
                  ? "text-cream"
                  : "text-brown group-hover:text-deep-navy",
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
                        ? "bg-cream/20 text-cream"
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
    <div className="flex min-h-screen flex-col bg-cream text-deep-navy lg:h-dvh lg:overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 shrink-0 border-b border-sand bg-surface-elevated/95 backdrop-blur-md lg:static">
        <div className="flex h-16 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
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
                customLogoSrc={branding?.logoUrl}
                customAlt={branding?.academyName}
                imageClassName="h-[24px] w-auto sm:h-[28px]"
              />
              <span className="hidden rounded-full border border-tan/45 bg-beige/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brown sm:inline-flex">
                Admin
              </span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-sand sm:inline-block"
            />

            <p className="hidden max-w-[200px] truncate font-serif text-lg text-navy sm:block md:max-w-xs">
              {currentPageTitle}
            </p>
          </div>

          {/* Top Bar Right: Website Link, Notifications, Theme Toggle, Profile, Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href={siteConfig.routes.home}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-sand bg-beige/55 px-3 py-1.5 text-xs font-medium text-deep-navy transition-colors hover:border-tan hover:bg-beige md:inline-flex"
            >
              <span>View Site</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-brown" />
            </Link>

            {/* Lead Notifications Popover */}
            <div ref={notificationWrapperRef} className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenNotificationsPath((prev) =>
                    prev === pathname ? null : pathname,
                  )
                }
                aria-expanded={isNotificationsOpen}
                aria-haspopup="true"
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} new leads)`
                    : "Notifications"
                }
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-sand bg-beige/55 text-deep-navy transition-colors hover:border-tan hover:bg-beige focus-visible:outline-2 focus-visible:outline-navy"
              >
                <Bell aria-hidden="true" className="h-4 w-4 text-brown" />
                {unreadCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-navy px-1 py-0.5 text-[10px] font-semibold leading-none text-cream"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </button>

              <AnimatePresence>
                {isNotificationsOpen ? (
                  <motion.div
                    role="region"
                    aria-label="Recent enquiry notifications"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-[12px] border border-sand bg-surface-elevated shadow-elevated z-50"
                  >
                    <div className="flex items-center justify-between border-b border-sand bg-beige/45 px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
                          Enquiry Alerts
                        </p>
                        <p className="text-[11px] text-muted">
                          {unreadCount > 0
                            ? `${unreadCount} unread lead${unreadCount === 1 ? "" : "s"}`
                            : "No unread enquiries"}
                        </p>
                      </div>
                      <Link
                        href={siteConfig.routes.adminLeads}
                        onClick={() => setOpenNotificationsPath(null)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:text-brown"
                      >
                        <span>View all</span>
                        <ArrowRight aria-hidden="true" className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="divide-y divide-sand/70">
                      {unreadLeads.length > 0 ? (
                        unreadLeads.map((lead) => (
                          <Link
                            key={lead.id}
                            href={siteConfig.routes.adminLeads}
                            onClick={() => setOpenNotificationsPath(null)}
                            className="flex items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-beige/60"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-deep-navy">
                                {lead.name}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {lead.instrument || "Class Enquiry"}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-tan/18 px-2 py-0.5 text-[10px] font-medium text-brown">
                              {formatNotificationTime(lead.createdAt)}
                            </span>
                          </Link>
                        ))
                      ) : (
                        <p className="px-4 py-6 text-center text-xs text-muted">
                          You&apos;re all caught up.
                        </p>
                      )}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <ThemeToggle />

            {/* Admin Profile Pill */}
            <Link
              href={siteConfig.routes.adminSettings}
              aria-label="Open administrator profile settings"
              className="flex items-center gap-2.5 rounded-full border border-sand bg-beige/65 py-1 pl-1.5 pr-3 transition-colors hover:border-tan hover:bg-beige"
            >
              {admin.avatarUrl ? (
                <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-tan/55 bg-cream">
                  <Image
                    src={admin.avatarUrl}
                    alt={displayName}
                    fill
                    unoptimized={
                      !admin.avatarUrl.startsWith("/") &&
                      !admin.avatarUrl.includes(
                        ".supabase.co/storage/v1/object/public/",
                      )
                    }
                    sizes="32px"
                    className="object-cover"
                  />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold tracking-wider text-cream"
                >
                  {initials}
                </span>
              )}
              <div className="hidden leading-tight sm:block">
                <p className="max-w-[140px] truncate text-xs font-semibold text-deep-navy">
                  {displayName}
                </p>
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-brown">
                  <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                  <span>Admin</span>
                </p>
              </div>
            </Link>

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

      <div className="flex min-h-0 flex-1 lg:overflow-hidden">
        {/* Desktop Sidebar (Fixed Viewport Height) */}
        <aside
          aria-label="Admin navigation sidebar"
          className={cn(
            "relative z-30 hidden shrink-0 flex-col border-r border-sand bg-surface-elevated transition-[width] duration-200 pointer-events-auto lg:flex lg:h-full lg:overflow-y-auto",
            isCollapsed ? "w-[74px]" : "w-64",
          )}
        >
          {renderSidebarLinks(isCollapsed)}

          <div className="border-t border-sand p-3">
            {!isCollapsed ? (
              <div className="rounded-[10px] bg-beige/65 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
                <p className="font-semibold uppercase tracking-[0.14em] text-brown">
                  {branding?.shortName || siteConfig.shortName} Conservatory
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
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-sand bg-surface-elevated shadow-elevated focus:outline-none"
            >
              <div className="flex h-16 items-center justify-between border-b border-sand px-4">
                <AcademyLogo
                  tone="auto"
                  variant="compact"
                  asLink={false}
                  customLogoSrc={branding?.logoUrl}
                  customAlt={branding?.academyName}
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

        {/* Main Workspace Canvas (Independent Scroll Area) */}
        <main className="relative z-10 min-w-0 flex-1 academy-surface-cream lg:h-full lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-8 sm:py-8">
            {pathname !== siteConfig.routes.admin ? (
              <nav
                aria-label="Admin breadcrumb"
                className="mb-5 flex items-center gap-2 text-xs text-muted"
              >
                <Link
                  href={siteConfig.routes.admin}
                  className="font-medium text-brown transition-colors hover:text-deep-navy hover:underline"
                >
                  Dashboard
                </Link>
                <span aria-hidden="true" className="text-tan">
                  /
                </span>
                <span aria-current="page" className="font-semibold text-deep-navy">
                  {currentPageTitle}
                </span>
              </nav>
            ) : null}
            {children}
          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={isLogoutConfirmOpen}
        title="Sign out of Admin Panel?"
        description="Your active session will end and you will be returned to the public website."
        confirmLabel="Log Out"
        tone="default"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setIsLogoutConfirmOpen(false)}
      />
    </div>
  );
}
