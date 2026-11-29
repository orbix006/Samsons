"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Menu } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { siteConfig, type NavItem } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

const MobileNavDrawer = dynamic(
  () =>
    import("@/components/layout/mobile-nav-drawer").then(
      (mod) => mod.MobileNavDrawer,
    ),
  { ssr: false },
);

export interface SiteHeaderProps {
  authSlot?: ReactNode;
}

export function SiteHeader({ authSlot }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const isHomePage = pathname === "/";

  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [hasLoadedDrawer, setHasLoadedDrawer] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("home");
  const lastScrollYRef = useRef(0);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  const isSolidHeader = !isHomePage || isScrolled;
  const visibleActiveSection = isHomePage ? activeSection : "";

  useEffect(() => {
    const updateScrollAndActiveSection = () => {
      const currentY = window.scrollY;
      const pastThreshold = currentY > 60;
      setIsScrolled(pastThreshold);

      if (isMobileOpen || currentY <= 60) {
        setIsHidden(false);
      } else if (currentY > lastScrollYRef.current + 6) {
        setIsHidden(true);
      } else if (currentY < lastScrollYRef.current - 6) {
        setIsHidden(false);
      }

      lastScrollYRef.current = currentY;

      // Update active nav item based on mounted sections in viewport
      if (currentY < 80) {
        setActiveSection("home");
        return;
      }

      const nearPageBottom =
        window.innerHeight + currentY >=
        document.documentElement.scrollHeight - 24;
      if (nearPageBottom) {
        const lastSection = siteConfig.navItems[siteConfig.navItems.length - 1];
        if (document.getElementById(lastSection.sectionId)) {
          setActiveSection(lastSection.sectionId);
          return;
        }
      }

      const probeY = window.innerHeight * 0.35;
      for (let i = siteConfig.navItems.length - 1; i >= 0; i -= 1) {
        const item = siteConfig.navItems[i];
        const el = document.getElementById(item.sectionId);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= probeY && rect.bottom >= 80) {
            setActiveSection(item.sectionId);
            break;
          }
        }
      }
    };

    updateScrollAndActiveSection();
    window.addEventListener("scroll", updateScrollAndActiveSection, {
      passive: true,
    });
    return () =>
      window.removeEventListener("scroll", updateScrollAndActiveSection);
  }, [isMobileOpen]);

  const handleLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (window.location.pathname === "/") {
      event.preventDefault();
      setActiveSection("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavigate = (item: NavItem) => {
    setActiveSection(item.sectionId);

    if (!isHomePage) {
      router.push(item.href);
      return;
    }

    if (item.sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const target = document.getElementById(item.sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    toast(`${item.label} section coming next`, {
      description:
        item.sectionId === "studio"
          ? "Events will scroll to the Studio section once it is added."
          : "This section is scheduled for an upcoming build phase.",
    });
  };

  const handleCloseMobile = () => {
    setIsMobileOpen(false);
    setIsHidden(false);
    window.requestAnimationFrame(() => {
      hamburgerRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <>
      <motion.header
        initial={false}
        animate={{ y: isHidden && !isMobileOpen ? "-100%" : "0%" }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
        }
        data-scrolled={isSolidHeader ? "true" : "false"}
        className={cn(
          "group/header fixed left-0 right-0 top-0 z-40 w-full transition-colors duration-300 motion-reduce:transition-none",
          isSolidHeader
            ? "border-b border-sand bg-cream/95 shadow-soft backdrop-blur-md"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <div className="container-academy grid h-20 grid-cols-2 items-center lg:grid-cols-[1fr_auto_1fr]">
          {/* Left: Academy Logo */}
          <div className="justify-self-start">
            <AcademyLogo
              tone="auto"
              variant="compact"
              priority
              onClick={handleLogoClick}
            />
          </div>

          {/* Centre: Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-center gap-1 lg:flex"
          >
            {siteConfig.navItems.map((item) => {
              const isActive = visibleActiveSection === item.sectionId;
              return (
                <a
                  key={item.sectionId}
                  href={item.href}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavigate(item);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative whitespace-nowrap px-3.5 py-2 text-sm font-medium transition-colors duration-200 focus-visible:rounded-md",
                    isActive
                      ? "text-deep-navy"
                      : "text-muted hover:text-deep-navy",
                  )}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 380,
                              damping: 32,
                            }
                      }
                      className="absolute inset-x-3.5 bottom-0.5 h-[1.5px] rounded-full bg-tan transition-colors duration-300 motion-reduce:transition-none"
                    />
                  ) : null}
                </a>
              );
            })}
          </nav>

          {/* Right: Theme Toggle + Auth Icon + Mobile Hamburger */}
          <div className="flex items-center justify-self-end gap-2 sm:gap-2.5">
            <ThemeToggle />
            {authSlot}

            <button
              ref={hamburgerRef}
              type="button"
              onClick={() => {
                setHasLoadedDrawer(true);
                setIsMobileOpen(true);
              }}
              aria-label="Open navigation menu"
              aria-expanded={isMobileOpen}
              className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full border border-navy/35 bg-transparent text-deep-navy transition-colors duration-200 hover:border-tan hover:bg-tan/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:hidden"
            >
              <Menu aria-hidden="true" className="h-[19px] w-[19px]" />
            </button>
          </div>
        </div>
      </motion.header>

      {hasLoadedDrawer ? (
        <MobileNavDrawer
          isOpen={isMobileOpen}
          onClose={handleCloseMobile}
          navItems={siteConfig.navItems}
          activeSection={visibleActiveSection}
          onNavigate={handleNavigate}
        />
      ) : null}
    </>
  );
}
